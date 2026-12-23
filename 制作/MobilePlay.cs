
using System;
using System.Text;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Net.NetworkInformation;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Collections.Generic;
using System.Threading;
using System.Windows.Forms;
using System.Reflection;
[assembly: AssemblyTitle("大明世家 · 手机扫码玩")]
[assembly: AssemblyDescription("将本机的大明世家.html 提供给同一局域网的手机")]
[assembly: AssemblyVersion("1.0.0.0")]

namespace MingPhone {
    // QR 4-L, byte mode, mask 0. Local URLs are ASCII and shorter than 78 bytes.
    public sealed class Code {
        public const int N = 33;
        readonly bool[,] mark = new bool[N,N], set = new bool[N,N];
        public bool this[int x, int y] { get { return mark[x,y]; } }
        void Put(int x,int y,bool b) {
            if (x<0 || y<0 || x>=N || y>=N) return;
            mark[x,y]=b;set[x,y]=true;
        }
        void Finder(int x,int y) {
            for(int i=-4;i<=4;i++)for(int j=-4;j<=4;j++) {
                int d=Math.Max(Math.Abs(i),Math.Abs(j));
                Put(x+i,y+j,d!=4 && d!=2);
            }
        }
        static void Bits(List<int> list,int n,int len) {
            for(int i=len-1;i>=0;i--) list.Add((n>>i)&1);
        }
        static int Product(int a,int b) {
            int result=0;
            while(b>0) {
                if((b&1)!=0)result^=a;
                b>>=1;a<<=1;
                if(a>=256)a^=0x11d;
            }
            return result;
        }
        static byte[] Data(string url) {
            var input=Encoding.ASCII.GetBytes(url);
            if(input.Length>78)throw new ArgumentException("地址太长");
            var bits=new List<int>();
            Bits(bits,4,4);Bits(bits,input.Length,8);
            foreach(byte b in input)Bits(bits,b,8);
            Bits(bits,0,4);
            var data=new byte[100];
            for(int i=0;i<bits.Count;i++) data[i/8]|=(byte)(bits[i]<<(7-i%8));
            for(int i=bits.Count/8;i<80;i++) data[i]=(byte)(((i-bits.Count/8)%2==0)?236:17);
            // One block, 80 message and 20 parity bytes.
            int[] poly=new int[21];
            int root=1;poly[0]=1;
            for(int i=1;i<=20;i++) {
                for(int j=i;j>0;j--) poly[j]^=Product(poly[j-1],root);
                root=Product(root,2);
            }
            byte[] rem=(byte[])data.Clone();
            for(int i=0;i<80;i++){
                int b=rem[i];
                for(int j=0;j<=20;j++)rem[i+j]^=(byte)Product(b,poly[j]);
            }
            Array.Copy(rem,80,data,80,20);
            return data;
        }
        public Code(string url) {
            byte[] data=Data(url);
            for(int i=0;i<N;i++){Put(6,i,i%2==0);Put(i,6,i%2==0);}
            Finder(3,3);Finder(N-4,3);Finder(3,N-4);
            for(int dx=-2;dx<=2;dx++)for(int dy=-2;dy<=2;dy++)
                Put(26+dx,26+dy,Math.Max(Math.Abs(dx),Math.Abs(dy))!=1);
            for(int i=0;i<15;i++){
                bool b=((0x77c4>>i)&1)==1;
                if(i<8)Put(8,i<6?i:i+1,b);
                else Put(i==8?7:14-i,8,b);
                if(i<8)Put(N-i-1,8,b);
                else Put(8,N-15+i,b);
            }
            Put(8,N-8,true);
            int count=0;bool up=true;
            for(int r=N-1;r>0;r-=2){
                if(r==6)r--;
                for(int i=0;i<N;i++){
                    int y=up?N-1-i:i;
                    for(int x=r;x>=r-1;x--){
                        if(set[x,y])continue;
                        bool value=count<800 && ((data[count/8]>>(7-count%8))&1)!=0;
                        mark[x,y]=value^((x+y)%2==0);count++;
                    }
                }
                up=!up;
            }
        }
        public Bitmap Draw(int size) {
            var b=new Bitmap(size,size);
            using(Graphics g=Graphics.FromImage(b)){
                g.Clear(Color.White);
                int unit=size/(N+8),pad=(size-unit*N)/2;
                for(int x=0;x<N;x++)for(int y=0;y<N;y++)if(mark[x,y])
                    g.FillRectangle(Brushes.Black,pad+x*unit,pad+y*unit,unit,unit);
            }
            return b;
        }
    }

    public class Lan {
        public IPAddress Address, Mask;
        public string Name;
        public int Order;
        public override string ToString(){return Name+"  ·  "+Address;}
        public bool Local(IPAddress peer){
            byte[] m=Mask.GetAddressBytes(),a=Address.GetAddressBytes(),b=peer.GetAddressBytes();
            if(b.Length!=4||!Private(peer))return false;
            for(int i=0;i<4;i++)if((a[i]&m[i])!=(b[i]&m[i]))return false;
            return true;
        }
        static bool Private(IPAddress addr){
            var b=addr.GetAddressBytes();
            return b.Length==4&&(b[0]==10||(b[0]==172&&b[1]>=16&&b[1]<32)||(b[0]==192&&b[1]==168)||IPAddress.IsLoopback(addr));
        }
        public static List<Lan> Options(){
            var choices=new List<Lan>();
            foreach(var ni in NetworkInterface.GetAllNetworkInterfaces()){
                if(ni.OperationalStatus!=OperationalStatus.Up||ni.NetworkInterfaceType==NetworkInterfaceType.Loopback||ni.NetworkInterfaceType==NetworkInterfaceType.Tunnel) continue;
                try{
                    var info=ni.GetIPProperties();
                    bool gw=false;
                    foreach(var a in info.GatewayAddresses)if(a.Address.AddressFamily==AddressFamily.InterNetwork)gw=true;
                    foreach(var ip in info.UnicastAddresses){
                        if(ip.Address.AddressFamily!=AddressFamily.InterNetwork||IPAddress.IsLoopback(ip.Address)||!Private(ip.Address)||ip.IPv4Mask==null)continue;
                        int rank=(gw?4:0)+(ni.NetworkInterfaceType==NetworkInterfaceType.Wireless80211?2:0);
                        choices.Add(new Lan{Address=ip.Address,Mask=ip.IPv4Mask,Name=ni.Name,Order=rank});
                    }
                }catch(NetworkInformationException){}
            }
            choices.Sort((a,b)=>b.Order.CompareTo(a.Order));
            return choices;
        }
    }

    // Serve one fixed in-memory file. No path on the network is used as a filename.
    public sealed class GameServer : IDisposable {
        readonly TcpListener tcp;
        readonly Lan lan;
        readonly byte[] game;
        readonly string secret="/"+Guid.NewGuid().ToString("N");
        volatile bool closed;
        int active;
        public int Opened;
        public string Url{get;private set;}
        public GameServer(Lan network,byte[] page){
            lan=network;game=page;
            tcp=new TcpListener(lan.Address,18488);
            tcp.ExclusiveAddressUse=true;
            try{tcp.Start(10);}
            catch(SocketException){tcp.Stop();throw;}
            Url="http://"+tcp.LocalEndpoint+secret;
            var t=new Thread(Loop);t.IsBackground=true;t.Start();
        }
        void Loop(){
            while(!closed){
                TcpClient client;
                try{client=tcp.AcceptTcpClient();}
                catch(ObjectDisposedException){return;}
                catch(SocketException){return;}
                if(Interlocked.Increment(ref active)>8){client.Close();Interlocked.Decrement(ref active);continue;}
                ThreadPool.QueueUserWorkItem(Serve,client);
            }
        }
        void Serve(object value){
            try{
                using(var c=(TcpClient)value){
                    if(!lan.Local(((IPEndPoint)c.Client.RemoteEndPoint).Address))return;
                    c.ReceiveTimeout=3200;c.SendTimeout=15000;
                    using(var stream=c.GetStream()){
                        byte[] header=new byte[12288];int n=0;
                        while(n<header.Length){
                            int v=stream.ReadByte();if(v<0)return;
                            header[n++]=(byte)v;
                            if(n>=4&&v==10&&header[n-2]==13&&header[n-3]==10&&header[n-4]==13)break;
                        }
                        if(n>=header.Length||closed)return;
                        string[] first=Encoding.ASCII.GetString(header,0,n).Split('\n')[0].Trim().Split(' ');
                        bool ok=first.Length==3 && (first[0]=="GET"||first[0]=="HEAD") && first[1]==secret;
                        string status=ok?"200 OK":"404 Not Found";
                        string headers="HTTP/1.1 "+status+"\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: "+(ok?game.Length:0)+"\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nConnection: close\r\n\r\n";
                        var bytes=Encoding.ASCII.GetBytes(headers);
                        stream.Write(bytes,0,bytes.Length);
                        if(ok&&first[0]=="GET"){
                            stream.Write(game,0,game.Length);Interlocked.Increment(ref Opened);
                        }
                    }
                }
            }catch(IOException){}catch(SocketException){}catch(ObjectDisposedException){}
            finally{Interlocked.Decrement(ref active);}
        }
        public void Dispose(){closed=true;tcp.Stop();}
    }


    public sealed class Window : Form {
        readonly ComboBox networks = new ComboBox();
        readonly PictureBox picture = new PictureBox();
        readonly Label notice,heading;
        readonly TextBox address = new TextBox();
        readonly Button copy;
        readonly byte[] page;
        readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer();
        readonly Color ink = Color.FromArgb(32,79,70);
        readonly Color red = Color.FromArgb(164,58,41);
        GameServer server;
        static Font Face(int pixels,bool bold){
            return new Font("Microsoft YaHei UI",pixels,bold?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel);
        }
        Label Line(string text,int left,int top,int width,int height,int font,Color color,bool bold){
            var l=new Label{Text=text,Location=new Point(left,top),Size=new Size(width,height),TextAlign=ContentAlignment.MiddleCenter,Font=Face(font,bold),ForeColor=color,BackColor=BackColor,UseMnemonic=false};
            Controls.Add(l);return l;
        }
        Button ActionButton(string text,int left,int top,int width,int height,Color bg){
            var button=new Button{Text=text,Location=new Point(left,top),Size=new Size(width,height),Font=Face(14,false),FlatStyle=FlatStyle.Flat,BackColor=bg,ForeColor=Color.White,Cursor=Cursors.Hand};
            button.FlatAppearance.BorderSize=0;
            Controls.Add(button);return button;
        }
        public Window(byte[] html,List<Lan> choices){
            page=html;
            AutoScaleMode=AutoScaleMode.None;
            ClientSize=new Size(460,600);
            BackColor=Color.FromArgb(250,245,231);ForeColor=ink;
            ShowIcon=false;FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;
            StartPosition=FormStartPosition.CenterScreen;Text="大明世家 · 手机扫码玩";
            var label=Line("大 明 世 家",0,0,460,62,32,Color.FromArgb(255,243,206),true);
            label.Font=new Font("KaiTi",34,FontStyle.Bold,GraphicsUnit.Pixel);
            label.BackColor=ink;
            heading=Line("手机与电脑连同一 Wi-Fi，用相机或浏览器扫码",12,69,436,32,16,ink,true);
            picture.SetBounds(86,111,287,287);picture.BackColor=Color.White;
            Controls.Add(picture);
            notice=Line("请在手机浏览器中打开游戏",9,402,442,29,14,red,false);
            networks.SetBounds(25,440,321,31);networks.Font=Face(15,false);
            networks.DropDownStyle=ComboBoxStyle.DropDownList;
            networks.SelectedIndexChanged+=delegate{Start();};Controls.Add(networks);
            ActionButton("刷新网络",354,439,81,29,ink).Click+=delegate{Populate(Lan.Options());};
            address.SetBounds(25,482,321,29);address.Font=Face(14,false);
            address.ReadOnly=true;address.BackColor=Color.White;address.BorderStyle=BorderStyle.FixedSingle;
            Controls.Add(address);
            copy=ActionButton("复制网址",354,480,81,28,ink);
            copy.Click+=delegate{
                try{Clipboard.SetText(address.Text);notice.Text="已复制本次网址";}catch{address.SelectAll();address.Focus();}
            };
            Line("只分享游戏页面。关闭窗口后，二维码和网址即失效。",12,515,436,28,13,Color.FromArgb(104,88,63),false);
            ActionButton("停止分享并关闭",133,550,194,35,red).Click+=delegate{Close();};
            timer.Interval=1100;
            timer.Tick+=delegate{
                if(server!=null&&server.Opened>0){notice.Text="游戏已发送。首次加载完成后即可关闭此窗口。";notice.ForeColor=ink;timer.Stop();}
            };
            Populate(choices);
        }
        void Populate(List<Lan> choices){
            StopServer();networks.Items.Clear();
            foreach(Lan c in choices)networks.Items.Add(c);
            if(choices.Count>0)networks.SelectedIndex=0;
            else Fail("请连上家庭 Wi-Fi 或局域网，再点「刷新网络」。");
        }
        void StopServer(){
            timer.Stop();
            if(server!=null){server.Dispose();server=null;}
            var previous=picture.Image;picture.Image=null;if(previous!=null)previous.Dispose();
            address.Text="";copy.Enabled=false;
        }
        void Fail(string error){
            StopServer();notice.ForeColor=red;notice.Text=error;
            heading.Text="暂时无法生成二维码";
            picture.Visible=false;
        }
        void Start(){
            StopServer();
            var network=networks.SelectedItem as Lan;
            if(network==null)return;
            try{
                server=new GameServer(network,page);
                picture.Image=new Code(server.Url).Draw(287);
                picture.Visible=true;
                address.Text=server.Url;address.SelectionStart=0;copy.Enabled=true;
                heading.Text="手机与电脑连同一 Wi-Fi，用相机或浏览器扫码";
                notice.ForeColor=red;notice.Text="若无法打开，请检查 Wi-Fi 或切换下方网卡。";
                timer.Start();
            }catch(SocketException){Fail("请关闭重复打开的扫码窗口，或切换下方网卡。");}
        }
        protected override void OnFormClosed(FormClosedEventArgs e){
            StopServer();timer.Dispose();base.OnFormClosed(e);
        }
    }
    public static class Program {
        [STAThread] public static void Main(){
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            try{
                string path=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"大明世家.html");
                if(!File.Exists(path)){MessageBox.Show("请将本程序和「大明世家.html」放在同一个文件夹，再双击打开。","大明世家");return;}
                Application.Run(new Window(File.ReadAllBytes(path),Lan.Options()));
            }catch(Exception e){MessageBox.Show("未能启动手机扫码玩。"+Environment.NewLine+e.Message,"大明世家");}
        }
    }
}

