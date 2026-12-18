// Golazo V3 - lanzador (mismo servidor que V2; sirve la página "Grada / fanzine" de V3)
// Servidor web mínimo que:
//   - sirve la tienda (página de V1 incluida dentro del .exe) y la publica en la red local,
//   - añade el chat cliente <-> operador y el panel del operador con código QR (/operador).
// El panel del operador y su API solo responden a peticiones hechas desde este mismo PC.
// Compatible con el compilador csc.exe que trae Windows (.NET Framework 4, C# 5).

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;

static class GolazoStore
{
    const int FirstPort = 8530;
    const int LastPort = 8549;
    const string ResourcePrefix = "site/";

    static readonly Dictionary<string, byte[]> Files = new Dictionary<string, byte[]>(StringComparer.OrdinalIgnoreCase);
    static readonly Dictionary<string, string> Types = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
    {
        { ".html", "text/html; charset=utf-8" },
        { ".css",  "text/css; charset=utf-8" },
        { ".js",   "application/javascript; charset=utf-8" },
        { ".json", "application/json; charset=utf-8" },
        { ".svg",  "image/svg+xml" },
        { ".png",  "image/png" },
        { ".jpg",  "image/jpeg" },
        { ".ico",  "image/x-icon" },
        { ".ttf",  "font/ttf" },
        { ".woff2", "font/woff2" },
        { ".txt",  "text/plain; charset=utf-8" }
    };
    static readonly object ConsoleLock = new object();
    static int Port;
    static readonly List<string> LanUrls = new List<string>();

    static int Main(string[] args)
    {
        bool openBrowser = Array.IndexOf(args, "--sin-navegador") < 0;
        try { Console.OutputEncoding = Encoding.UTF8; } catch { }
        try { Console.Title = "Golazo V3 - tienda local + chat"; } catch { }

        LoadSite();
        if (!Files.ContainsKey("index.html"))
        {
            Console.WriteLine("Error: el ejecutable no contiene la página (index.html).");
            Pause();
            return 1;
        }

        TcpListener listener = null;
        for (int p = FirstPort; p <= LastPort && listener == null; p++)
        {
            try
            {
                // Comprobar primero que nadie use el puerto en localhost (Windows permite
                // abrir 0.0.0.0 aunque otro programa tenga 127.0.0.1 en el mismo puerto).
                TcpListener probe = new TcpListener(IPAddress.Loopback, p);
                probe.Start();
                probe.Stop();
                TcpListener candidate = new TcpListener(IPAddress.Any, p);
                candidate.ExclusiveAddressUse = true;
                candidate.Start();
                listener = candidate;
                Port = p;
            }
            catch (SocketException) { }
        }
        if (listener == null)
        {
            Console.WriteLine("No hay un puerto libre entre {0} y {1}. Cierra otras instancias e inténtalo de nuevo.", FirstPort, LastPort);
            Pause();
            return 1;
        }

        string localUrl = "http://localhost:" + Port + "/";
        string operatorUrl = localUrl + "operador";
        foreach (IPAddress ip in LanAddresses()) LanUrls.Add("http://" + ip + ":" + Port + "/");

        PrintBanner(localUrl, operatorUrl);

        Thread acceptThread = new Thread(delegate () { AcceptLoop(listener); });
        acceptThread.IsBackground = true;
        acceptThread.Start();

        if (openBrowser)
        {
            try { Process.Start(operatorUrl); }
            catch { Console.WriteLine("  (No se pudo abrir el navegador automáticamente; copia el enlace de arriba.)"); }
        }

        ManualResetEvent quit = new ManualResetEvent(false);
        Console.CancelKeyPress += delegate (object s, ConsoleCancelEventArgs e) { e.Cancel = true; quit.Set(); };
        quit.WaitOne();

        listener.Stop();
        Console.WriteLine();
        Console.WriteLine("  Tienda detenida. ¡Hasta pronto!");
        return 0;
    }

    // ------------------------------------------------------------------ archivos

    static void LoadSite()
    {
        Assembly asm = Assembly.GetExecutingAssembly();
        foreach (string name in asm.GetManifestResourceNames())
        {
            if (!name.StartsWith(ResourcePrefix, StringComparison.Ordinal)) continue;
            using (Stream s = asm.GetManifestResourceStream(name))
            using (MemoryStream ms = new MemoryStream())
            {
                s.CopyTo(ms);
                Files[name.Substring(ResourcePrefix.Length)] = ms.ToArray();
            }
        }

        // V2: se inyecta el chat y el QR en la página de V1 sin modificar sus archivos.
        byte[] index;
        if (Files.TryGetValue("index.html", out index) && Files.ContainsKey("v2/chat.js"))
        {
            string html = Encoding.UTF8.GetString(index);
            string tags = "  <link rel=\"stylesheet\" href=\"/v2/chat.css\">\n  <script src=\"/v2/qr.js\"></script>\n  <script src=\"/v2/chat.js\"></script>\n";
            int pos = html.LastIndexOf("</body>", StringComparison.OrdinalIgnoreCase);
            html = pos >= 0 ? html.Insert(pos, tags) : html + tags;
            Files["index.html"] = Encoding.UTF8.GetBytes(html);
        }
    }

    // Direcciones IPv4 de los adaptadores conectados a una red con puerta de enlace (Wi-Fi / Ethernet).
    static List<IPAddress> LanAddresses()
    {
        List<IPAddress> result = new List<IPAddress>();
        try
        {
            foreach (NetworkInterface ni in NetworkInterface.GetAllNetworkInterfaces())
            {
                if (ni.OperationalStatus != OperationalStatus.Up) continue;
                if (ni.NetworkInterfaceType == NetworkInterfaceType.Loopback || ni.NetworkInterfaceType == NetworkInterfaceType.Tunnel) continue;
                IPInterfaceProperties props = ni.GetIPProperties();
                bool hasGateway = false;
                foreach (GatewayIPAddressInformation g in props.GatewayAddresses)
                {
                    if (g.Address.AddressFamily == AddressFamily.InterNetwork && !g.Address.Equals(IPAddress.Any)) hasGateway = true;
                }
                if (!hasGateway) continue;
                foreach (UnicastIPAddressInformation u in props.UnicastAddresses)
                {
                    if (u.Address.AddressFamily != AddressFamily.InterNetwork) continue;
                    if (u.Address.ToString().StartsWith("169.254.")) continue;
                    result.Add(u.Address);
                }
            }
        }
        catch { }
        return result;
    }

    static void PrintBanner(string localUrl, string operatorUrl)
    {
        Console.WriteLine();
        WriteColor("  GOLAZO V3  ·  tienda demo \"Grada / fanzine\" + chat con clientes", ConsoleColor.Yellow);
        Console.WriteLine("  ─────────────────────────────────────────────────────────");
        Console.WriteLine();
        Console.WriteLine("  Panel del operador (QR + chats) — solo en este PC:");
        WriteColor("     " + operatorUrl, ConsoleColor.Yellow);
        Console.WriteLine();
        Console.WriteLine("  Tienda en este equipo:");
        WriteColor("     " + localUrl, ConsoleColor.Yellow);
        Console.WriteLine();
        if (LanUrls.Count > 0)
        {
            Console.WriteLine("  Desde un celular, tablet u otro PC en la MISMA red Wi-Fi");
            Console.WriteLine("  (o escanea el código QR que aparece en el panel del operador):");
            foreach (string u in LanUrls) WriteColor("     " + u, ConsoleColor.Cyan);
            Console.WriteLine();
            Console.WriteLine("  Si Windows pregunta por el Firewall, permite el acceso en \"Redes privadas\".");
        }
        else
        {
            Console.WriteLine("  (No se detectó una red local: solo estará disponible en este equipo.)");
        }
        Console.WriteLine();
        Console.WriteLine("  Deja esta ventana abierta mientras usas la tienda.");
        Console.WriteLine("  Para detenerla, cierra la ventana o pulsa Ctrl+C.");
        Console.WriteLine();
        Console.WriteLine("  Actividad:");
    }

    // ------------------------------------------------------------------ HTTP

    class Request
    {
        public string Method;
        public string Path;
        public Dictionary<string, string> Query = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        public byte[] Body = new byte[0];
        public bool IsLocal;
        public string Remote = "?";
    }

    class Response
    {
        public int Status = 200;
        public string Reason = "OK";
        public string Type = "text/plain; charset=utf-8";
        public byte[] Body = new byte[0];
        public bool NoStore;
    }

    static void AcceptLoop(TcpListener listener)
    {
        while (true)
        {
            TcpClient client;
            try { client = listener.AcceptTcpClient(); }
            catch { return; }
            ThreadPool.QueueUserWorkItem(delegate { Handle(client); });
        }
    }

    static void Handle(TcpClient client)
    {
        try
        {
            using (client)
            {
                client.ReceiveTimeout = 5000;
                client.SendTimeout = 10000;
                NetworkStream ns = client.GetStream();
                Request req = ReadRequest(ns);
                if (req == null) return;
                IPEndPoint remote = client.Client.RemoteEndPoint as IPEndPoint;
                if (remote != null)
                {
                    req.IsLocal = IPAddress.IsLoopback(remote.Address);
                    req.Remote = remote.Address.ToString();
                }

                Response res = Route(req);
                string head = string.Format(
                    "HTTP/1.1 {0} {1}\r\nContent-Type: {2}\r\nContent-Length: {3}\r\nCache-Control: {4}\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n",
                    res.Status, res.Reason, res.Type, res.Body.Length, res.NoStore ? "no-store" : "no-cache");
                byte[] headBytes = Encoding.ASCII.GetBytes(head);
                ns.Write(headBytes, 0, headBytes.Length);
                if (req.Method != "HEAD") ns.Write(res.Body, 0, res.Body.Length);
                ns.Flush();
            }
        }
        catch { }
    }

    static Request ReadRequest(NetworkStream ns)
    {
        byte[] buf = new byte[8192];
        MemoryStream acc = new MemoryStream();
        int headerEnd = -1;
        while (headerEnd < 0)
        {
            int n = ns.Read(buf, 0, buf.Length);
            if (n <= 0) return null;
            acc.Write(buf, 0, n);
            if (acc.Length > 32768) return null;
            headerEnd = FindHeaderEnd(acc.GetBuffer(), (int)acc.Length);
        }
        byte[] all = acc.ToArray();
        string[] lines = Encoding.ASCII.GetString(all, 0, headerEnd).Split(new string[] { "\r\n" }, StringSplitOptions.None);
        string[] parts = lines[0].Split(' ');
        if (parts.Length < 2) return null;

        Request req = new Request();
        req.Method = parts[0].ToUpperInvariant();
        string target = parts[1];
        int hash = target.IndexOf('#');
        if (hash >= 0) target = target.Substring(0, hash);
        int q = target.IndexOf('?');
        if (q >= 0)
        {
            foreach (string pair in target.Substring(q + 1).Split('&'))
            {
                if (pair.Length == 0) continue;
                int eq = pair.IndexOf('=');
                string k = Decode(eq >= 0 ? pair.Substring(0, eq) : pair);
                string v = eq >= 0 ? Decode(pair.Substring(eq + 1)) : "";
                req.Query[k] = v;
            }
            target = target.Substring(0, q);
        }
        req.Path = Decode(target).TrimStart('/');

        int contentLength = 0;
        for (int i = 1; i < lines.Length; i++)
        {
            int colon = lines[i].IndexOf(':');
            if (colon > 0 && lines[i].Substring(0, colon).Trim().Equals("Content-Length", StringComparison.OrdinalIgnoreCase))
                int.TryParse(lines[i].Substring(colon + 1).Trim(), out contentLength);
        }
        if (contentLength < 0 || contentLength > 65536) return null;

        int bodyStart = headerEnd + 4;
        MemoryStream body = new MemoryStream();
        body.Write(all, bodyStart, all.Length - bodyStart);
        while (body.Length < contentLength)
        {
            int n = ns.Read(buf, 0, buf.Length);
            if (n <= 0) break;
            body.Write(buf, 0, n);
        }
        byte[] bodyBytes = body.ToArray();
        if (bodyBytes.Length > contentLength) Array.Resize(ref bodyBytes, contentLength);
        req.Body = bodyBytes;
        return req;
    }

    static int FindHeaderEnd(byte[] b, int len)
    {
        for (int i = 0; i + 3 < len; i++)
            if (b[i] == 13 && b[i + 1] == 10 && b[i + 2] == 13 && b[i + 3] == 10) return i;
        return -1;
    }

    static string Decode(string s)
    {
        try { return Uri.UnescapeDataString(s.Replace('+', ' ')); }
        catch { return ""; }
    }

    static Response Route(Request r)
    {
        if (r.Path.StartsWith("api/", StringComparison.OrdinalIgnoreCase)) return Api(r);
        if (r.Method != "GET" && r.Method != "HEAD") return TextRes(405, "Method Not Allowed", "Método no permitido");

        string path = r.Path;
        if (path.Equals("operador", StringComparison.OrdinalIgnoreCase) || path.Equals("operador/", StringComparison.OrdinalIgnoreCase)) path = "operador.html";
        if (path.Length == 0 || path.EndsWith("/")) path += "index.html";

        if (path.Equals("operador.html", StringComparison.OrdinalIgnoreCase) && !r.IsLocal)
            return HtmlRes(403, "Forbidden", "Acceso restringido", "El panel del operador solo se puede abrir en el PC donde corre la tienda.");

        byte[] body;
        if (!Files.TryGetValue(path, out body))
            return HtmlRes(404, "Not Found", "404", "Página no encontrada.");

        Response res = new Response();
        string type;
        res.Type = Types.TryGetValue(Path.GetExtension(path), out type) ? type : "application/octet-stream";
        res.Body = body;
        if (path == "index.html")
            Log(string.Format("[TIENDA] abierta desde {0}", r.IsLocal ? "este equipo" : r.Remote));
        return res;
    }

    static Response TextRes(int status, string reason, string text)
    {
        Response res = new Response();
        res.Status = status; res.Reason = reason;
        res.Body = Encoding.UTF8.GetBytes(text);
        return res;
    }

    static Response HtmlRes(int status, string reason, string title, string message)
    {
        Response res = new Response();
        res.Status = status; res.Reason = reason;
        res.Type = "text/html; charset=utf-8";
        res.Body = Encoding.UTF8.GetBytes(
            "<!doctype html><meta charset=utf-8><meta name=viewport content=\"width=device-width,initial-scale=1\"><title>" + title +
            "</title><body style=\"font-family:system-ui,sans-serif;text-align:center;padding:60px 20px;background:#f4f5f0;color:#0f172a\"><h1>" + title +
            "</h1><p>" + message + "</p><a href=\"/\" style=\"color:#0b3d2e;font-weight:700\">Ir a la tienda</a>");
        return res;
    }

    // ------------------------------------------------------------------ chat

    class ChatMessage { public int Id; public string From; public string Text; public long Ts; }

    class Conversation
    {
        public string Id;
        public string Name;
        public string Device;
        public long Created;
        public long LastSeen;
        public long LastActivity;
        public int ReadByOperator;
        public List<ChatMessage> Messages = new List<ChatMessage>();
    }

    static readonly object ChatLock = new object();
    static readonly Dictionary<string, Conversation> Convs = new Dictionary<string, Conversation>();
    static readonly Regex ConvIdRx = new Regex("^[A-Za-z0-9-]{8,64}$");
    static int NextMsgId = 1;
    static long OperatorSeen;
    const int MaxConvs = 300;
    const int MaxMsgsPerConv = 1000;
    const int MaxText = 500;
    const int MaxName = 30;
    const long OnlineMs = 12000;

    static Response Api(Request r)
    {
        long now = Now();
        string p = r.Path.ToLowerInvariant();
        try
        {
            // Datos para la página: si quien pide es el operador (este PC) y los enlaces de red para el QR.
            if (p == "api/info" && r.Method == "GET")
            {
                Dictionary<string, object> d = new Dictionary<string, object>();
                d["operator"] = r.IsLocal;
                d["port"] = Port;
                d["urls"] = LanUrls;
                lock (ChatLock) d["operatorOnline"] = now - OperatorSeen < OnlineMs;
                return JsonRes(d);
            }

            // ---- Cliente (teléfono) ----
            if (p == "api/chat/send" && r.Method == "POST")
            {
                Dictionary<string, object> b = ParseBody(r);
                string conv = Str(b, "conv");
                string text = Clean(Str(b, "text"), MaxText);
                string name = Clean(Str(b, "name"), MaxName).Replace("\n", " ");
                if (!ConvIdRx.IsMatch(conv) || text.Length == 0) return JsonError(400, "Datos inválidos");
                ChatMessage m;
                string who;
                lock (ChatLock)
                {
                    Conversation c;
                    if (!Convs.TryGetValue(conv, out c))
                    {
                        if (Convs.Count >= MaxConvs) return JsonError(503, "Demasiadas conversaciones");
                        c = new Conversation();
                        c.Id = conv;
                        c.Created = now;
                        c.Name = "Cliente " + (Convs.Count + 1);
                        Convs[conv] = c;
                    }
                    if (name.Length > 0) c.Name = name;
                    c.Device = r.Remote;
                    c.LastSeen = now;
                    m = AddMessage(c, "cliente", text, now);
                    who = c.Name;
                }
                Log(string.Format("[CHAT] {0}: {1}", who, OneLine(text)));
                return JsonRes(MsgDict(m));
            }

            if (p == "api/chat/messages" && r.Method == "GET")
            {
                string conv = Q(r, "conv");
                int since = ToInt(Q(r, "since"));
                List<object> list = new List<object>();
                bool online;
                lock (ChatLock)
                {
                    Conversation c;
                    if (ConvIdRx.IsMatch(conv) && Convs.TryGetValue(conv, out c))
                    {
                        c.LastSeen = now;
                        foreach (ChatMessage m in c.Messages) if (m.Id > since) list.Add(MsgDict(m));
                    }
                    online = now - OperatorSeen < OnlineMs;
                }
                Dictionary<string, object> d = new Dictionary<string, object>();
                d["messages"] = list;
                d["operatorOnline"] = online;
                return JsonRes(d);
            }

            // ---- Operador (solo este PC) ----
            if (p.StartsWith("api/op/"))
            {
                if (!r.IsLocal) return JsonError(403, "Solo el operador de la tienda");

                if (p == "api/op/conversations" && r.Method == "GET")
                {
                    List<object> list = new List<object>();
                    int totalUnread = 0;
                    lock (ChatLock)
                    {
                        OperatorSeen = now;
                        List<Conversation> all = new List<Conversation>(Convs.Values);
                        all.Sort(delegate (Conversation a, Conversation b2) { return b2.LastActivity.CompareTo(a.LastActivity); });
                        foreach (Conversation c in all)
                        {
                            int unread = 0;
                            foreach (ChatMessage m in c.Messages) if (m.From == "cliente" && m.Id > c.ReadByOperator) unread++;
                            totalUnread += unread;
                            Dictionary<string, object> d = new Dictionary<string, object>();
                            d["id"] = c.Id;
                            d["name"] = c.Name;
                            d["device"] = c.Device;
                            d["online"] = now - c.LastSeen < OnlineMs;
                            d["unread"] = unread;
                            d["lastActivity"] = c.LastActivity;
                            d["last"] = c.Messages.Count > 0 ? MsgDict(c.Messages[c.Messages.Count - 1]) : null;
                            list.Add(d);
                        }
                    }
                    Dictionary<string, object> res = new Dictionary<string, object>();
                    res["conversations"] = list;
                    res["unread"] = totalUnread;
                    return JsonRes(res);
                }

                if (p == "api/op/messages" && r.Method == "GET")
                {
                    string conv = Q(r, "conv");
                    int since = ToInt(Q(r, "since"));
                    List<object> list = new List<object>();
                    lock (ChatLock)
                    {
                        OperatorSeen = now;
                        Conversation c;
                        if (!Convs.TryGetValue(conv, out c)) return JsonError(404, "Conversación no encontrada");
                        foreach (ChatMessage m in c.Messages)
                        {
                            if (m.Id > since) list.Add(MsgDict(m));
                            if (m.Id > c.ReadByOperator) c.ReadByOperator = m.Id;
                        }
                        Dictionary<string, object> d = new Dictionary<string, object>();
                        d["messages"] = list;
                        d["name"] = c.Name;
                        d["device"] = c.Device;
                        d["online"] = now - c.LastSeen < OnlineMs;
                        return JsonRes(d);
                    }
                }

                if (p == "api/op/send" && r.Method == "POST")
                {
                    Dictionary<string, object> b = ParseBody(r);
                    string conv = Str(b, "conv");
                    string text = Clean(Str(b, "text"), MaxText);
                    if (text.Length == 0) return JsonError(400, "Mensaje vacío");
                    ChatMessage m;
                    string who;
                    lock (ChatLock)
                    {
                        OperatorSeen = now;
                        Conversation c;
                        if (!Convs.TryGetValue(conv, out c)) return JsonError(404, "Conversación no encontrada");
                        m = AddMessage(c, "operador", text, now);
                        c.ReadByOperator = m.Id;
                        who = c.Name;
                    }
                    Log(string.Format("[TÚ → {0}] {1}", who, OneLine(text)));
                    return JsonRes(MsgDict(m));
                }
            }

            return JsonError(404, "Ruta no encontrada");
        }
        catch (Exception)
        {
            return JsonError(400, "Solicitud inválida");
        }
    }

    static ChatMessage AddMessage(Conversation c, string from, string text, long now)
    {
        ChatMessage m = new ChatMessage();
        m.Id = NextMsgId++;
        m.From = from;
        m.Text = text;
        m.Ts = now;
        c.Messages.Add(m);
        if (c.Messages.Count > MaxMsgsPerConv) c.Messages.RemoveAt(0);
        c.LastActivity = now;
        return m;
    }

    static Dictionary<string, object> MsgDict(ChatMessage m)
    {
        Dictionary<string, object> d = new Dictionary<string, object>();
        d["id"] = m.Id;
        d["from"] = m.From;
        d["text"] = m.Text;
        d["ts"] = m.Ts;
        return d;
    }

    static Dictionary<string, object> ParseBody(Request r)
    {
        string json = Encoding.UTF8.GetString(r.Body);
        Dictionary<string, object> d = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(json);
        return d ?? new Dictionary<string, object>();
    }

    static string Str(Dictionary<string, object> d, string key)
    {
        object v;
        return d.TryGetValue(key, out v) && v != null ? Convert.ToString(v) : "";
    }

    static string Q(Request r, string key)
    {
        string v;
        return r.Query.TryGetValue(key, out v) ? v : "";
    }

    static int ToInt(string s)
    {
        int n;
        return int.TryParse(s, out n) ? n : 0;
    }

    static string Clean(string s, int max)
    {
        if (s == null) return "";
        StringBuilder sb = new StringBuilder(s.Length);
        foreach (char ch in s.Replace("\r\n", "\n"))
        {
            if (ch == '\n' || !char.IsControl(ch)) sb.Append(ch);
        }
        string t = sb.ToString().Trim();
        return t.Length > max ? t.Substring(0, max) : t;
    }

    static string OneLine(string s)
    {
        string t = s.Replace("\n", " ");
        return t.Length > 80 ? t.Substring(0, 77) + "..." : t;
    }

    static Response JsonRes(object o)
    {
        Response res = new Response();
        res.Type = "application/json; charset=utf-8";
        res.NoStore = true;
        res.Body = Encoding.UTF8.GetBytes(new JavaScriptSerializer().Serialize(o));
        return res;
    }

    static Response JsonError(int status, string message)
    {
        Dictionary<string, object> d = new Dictionary<string, object>();
        d["error"] = message;
        Response res = JsonRes(d);
        res.Status = status;
        res.Reason = status == 403 ? "Forbidden" : status == 404 ? "Not Found" : status == 503 ? "Service Unavailable" : "Bad Request";
        return res;
    }

    static long Now()
    {
        return (long)(DateTime.UtcNow - new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc)).TotalMilliseconds;
    }

    // ------------------------------------------------------------------ consola

    static void Log(string text)
    {
        lock (ConsoleLock) Console.WriteLine("   {0:HH:mm:ss}  {1}", DateTime.Now, text);
    }

    static void WriteColor(string text, ConsoleColor color)
    {
        lock (ConsoleLock)
        {
            ConsoleColor old = Console.ForegroundColor;
            Console.ForegroundColor = color;
            Console.WriteLine(text);
            Console.ForegroundColor = old;
        }
    }

    static void Pause()
    {
        Console.WriteLine("Pulsa ENTER para salir.");
        try { Console.ReadLine(); } catch { }
    }
}
