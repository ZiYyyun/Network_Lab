/* ═══════════════════════════════════════════════════════════════
   PKT-01 · 封包精灵 — 全局可拖拽悬浮交互伴侣（计网实验室专属）
   ═══════════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";

  var DSL = global.DSL;
  var esc = DSL.esc;

  var CHAPTER_INTRO = {
    "osi-stack":  "欢迎来到计网入口！每一层协议就像给快递加穿纸箱：L4 管端口，L3 管 IP，L2 管这一跳 MAC。",
    "link-layer": "局域网没有路由器帮忙指路！全靠广播吼一嗓子（ARP）和交换机悄悄记住源 MAC 在哪个端口。",
    "ip-nat":     "IP 路由永远只认「最长前缀匹配 LPM」；而家里几十台设备共用一个公网 IP 全靠 NAT 记账端口！",
    "routing":    "OSPF 是全网拿着同一张地图算最短路，RIP 是靠邻居口口相传——一断网就容易踢皮球死循环！",
    "tcp-conn":   "三次握手为了把幽灵旧 SYN 挡在门外；四次挥手是因为一方说不发了，另一方可能还有话说！",
    "tcp-flow":   "滑动窗口把单发等待变成流水线狂飙，cwnd 探针碰到 3 次冗余 ACK 就温柔折半，RTO 超时直接归 1！",
    "http-dns":   "DNS 是全网最忙的电话簿；HTTP/2 败给 TCP 队头阻塞，于是 HTTP/3 直接在 UDP 上另起炉灶（QUIC）！",
    "tls-sec":    "TLS 1.3 用 KeyShare 把握手压成 1 RTT 还能前向保密；没有 CA 公钥验签，ECDHE 也会被中间人掉包！"
  };

  var SUBLAB_INSIGHT = {
    "osi-stack/encap": {
      enter: "发送端自顶向下层层加头、L2 尾部贴 <code>4B FCS</code>；接收端自底向上校验并剥壳交付！",
      aha: "路由器转发时只拆到 L3 IP 层改写下一跳 MAC，绝不乱动你的 L4 TCP 与 L7 数据载荷！",
      trap: "以太网 <code>MTU = 1500B</code> 指的是 IP 分组最大总长，超过就需要 IP 分片或触发 PMTUD！"
    },
    "osi-stack/url": {
      enter: "冷站首访需要经历 <code>DNS + TCP + TLS + HTTP</code> 接力往返，缓存与复用可将延迟压到极限！",
      aha: "命中浏览器 DNS 缓存 + HTTP/2 Keep-Alive 连接复用，首包瞬间压到仅剩 <code>1 RTT</code>！",
      trap: "网页引入多个跨域 CDN 域名会各自触发一轮 DNS + TCP + TLS 握手开销！"
    },
    "link-layer/arp": {
      enter: "内网不知道网关 MAC 怎么办？发一嗓子 <code>FF:FF:FF:FF:FF:FF</code> 全网广播寻址！",
      aha: "跨网访问公网 IP 时，ARP 查询的是<b>默认网关 IP</b> 的 MAC，而不是远端公网服务器 IP！",
      trap: "经典 ARP 毫无身份校验，点击「💥 触发 ARP 欺骗投毒」看伪造应答直接覆写主机缓存！"
    },
    "link-layer/switch": {
      enter: "记住黄金口诀：二层交换机看帧的<b>源 MAC</b>记端口，查帧的<b>目的 MAC</b>做精准单播或泛洪！",
      aha: "只有第一次未知单播才向除入端口外的所有口泛洪；双向都学会后实现 100% 静音点对点转发！",
      trap: "若两台交换机间误接出物理环路且没开 STP，广播包会瞬间酿成指数级广播风暴！"
    },
    "ip-nat/cidr": {
      enter: "路由器转发表哪怕有好几条都能匹配目的 IP，也必定遵守 <code>Longest Prefix Match (LPM)</code>！",
      aha: "<code>/26</code> 的前缀比 <code>/16</code> 和默认路由 <code>/0</code> 更长更具体，所以优先级最高！",
      trap: "算子网可用主机数要扣掉全 0 的网络号与全 1 的广播地址，即 <code>2^(32-prefix) - 2</code>！"
    },
    "ip-nat/nat": {
      enter: "<code>NAPT</code> 把内网 <code>IP:Port</code> 改写成公网 IP 的映射端口，回包靠映射表精确还原送回家。",
      aha: "纯 Basic NAT 只能 1:1 映射 IP；加上<b>端口号转换</b>才让成百上千台内网电脑共用同一个公网 IP！",
      trap: "修改 IP 与 Port 后网关必须重算 IP 首部和 TCP/UDP 伪首部校验和，否则对端直接丢包！"
    },
    "routing/ospf": {
      enter: "<code>OSPF</code> 洪泛 LSA 同步全区同一张 LSDB 拓扑图，再各自独立跑 Dijkstra 算出无环最短路径树！",
      aha: "OSPF 按链路带宽计算 Cost，R2-R4 链路一旦降速拥塞会秒级绕行 R1→R2→R3→R4！",
      trap: "大型 OSPF 必须划分为 Area 0 骨干区与非骨干区，否则几千台设备全网跑 SPF 吃不消！"
    },
    "routing/rip": {
      enter: "只靠邻居数字估计距离的 Bellman-Ford 协议，在断网瞬间极易互相误信酿成路由环路！",
      aha: "多亏 IP 头每跳减 1 的 <code>TTL</code> 保险丝与 RIP <code>16 = ∞</code>，环路包裹才不会永生永世死循环！",
      trap: "水平分割与毒性逆转能拦住两跳环路，但面对三台路由器的大环照样需要靠 TTL 和 16 上限兜底！"
    },
    "tcp-conn/handshake": {
      enter: "三次握手同步双方随机 <code>ISN</code> 序列号，并确认 Client 与 Server 的收发信道全双工均正常！",
      aha: "点击「💥 若只有两次握手」看历史幽灵 SYN 迟到：三次握手下 Client 会直接回 <code>RST</code> 及时清理！",
      trap: "SYN Flood 恶意发满半连接但故意不回第三次 ACK，Linux 内核靠 <code>SYN Cookie</code> 无状态防身！"
    },
    "tcp-conn/wave": {
      enter: "主动方发起 <code>FIN</code> 先关发送通道；被动方回 <code>ACK</code> 进入 <code>CLOSE_WAIT</code> 继续发完剩余数据！",
      aha: "<code>TIME_WAIT</code> 等 2MSL 一防最后 ACK 丢包重传，二防旧连接游荡残包污染复用端口！",
      trap: "线上排查发现海量持久 <code>CLOSE_WAIT</code>？100% 是后端代码忘记调用 <code>socket.close()</code> 泄漏句柄！"
    },
    "tcp-flow/sliding": {
      enter: "滑动窗口连续发包不再干等一问一答；接收端靠连续 <b>3 次冗余 ACK</b> 暗号火速催发重传！",
      aha: "Seq=2 丢失后，Seq=3、4、5 乱序到达连发 3 个 <code>ack=2</code>，触发 <code>Fast Retransmit</code> 不必死等 RTO！",
      trap: "如果丢失的是最后一块且后面没包了，收不到 3 个 DupACK 就只能靠兜底的 RTO 超时重传！"
    },
    "tcp-flow/congestion": {
      enter: "<code>Slow Start</code> 每 RTT 翻倍爬坡试探上限，跨越 <code>ssthresh</code> 后改为温和的线性加性增。",
      aha: "3×DupACK 说明后续包还能通过（轻拥塞）→ 快恢复折半；RTO 超时死寂（重拥塞）→ <code>cwnd</code> 打回 1！",
      trap: "传统基于丢包的 Reno/CUBIC 容易填满路由器缓冲区拉高延迟（Bufferbloat），现代 BBR 改测 BtlBw 与 RTprop！"
    },
    "http-dns/dns": {
      enter: "PC 向 <code>Local DNS</code> 发懒人递归查询；Local DNS 自己依次向 <code>Root → TLD → Auth</code> 迭代追问！",
      aha: "全网每天千亿次域名解析，多亏根服务器只做轻量指路 Referral + 各地解析器靠 <code>TTL</code> 缓存扛住流量！",
      trap: "DNS 默认走 UDP 53，但响应超过 512B 截断或主从区域同步时会自动切换回 TCP 53！"
    },
    "http-dns/http-evo": {
      enter: "HTTP/1.1 卡在应用层串行队列；HTTP/2 多路复用却仍在单 TCP 里被一个丢包连坐阻塞全流！",
      aha: "<code>HTTP/3 (QUIC)</code> 基于 UDP 在用户态实现彼此隔离的 Stream，Stream 1 丢包绝不连累 Stream 3！",
      trap: "从 Wi-Fi 切到 5G 导致 IP 变化时 TCP 必定断开重连，QUIC 靠 Connection ID 做到连接无感漫游！"
    },
    "tls-sec/handshake": {
      enter: "TLS 1.3 直接在首包 <code>ClientHello</code> 预带 <code>KeyShare(aG)</code>，废除静态 RSA 实现极速 <b>1 RTT</b>！",
      aha: "<code>ECDHE</code> 临时私钥用完即毁，就算十年后服务端长期证书私钥泄漏也解不开今天的加密抓包（PFS）！",
      trap: "TLS 1.3 的 <code>0-RTT</code> 早数据虽快却可能遭重放攻击，只能用于幂等 GET 查询，严禁直接用于扣款 POST！"
    },
    "tls-sec/mitm": {
      enter: "ECDHE 自己防不住主动中间人掉包换公钥——必须靠操作系统信任库里的 <code>CA 数字签名</code>验明正身！",
      aha: "点击「🛡️ 模拟拦截中间人伪造证书」看浏览器如何比对 SHA-256 摘要并当场熔断伪造站点！",
      trap: "证书不仅要校验 CA 签名链，还要同时核对有效期、是否被 CRL/OCSP 吊销以及 SAN 域名匹配！"
    }
  };

  var JOKES = [
    "我是一个 UDP 笑话……算了，我不管你有没有笑，反正我已经发完了。",
    "TCP 走进酒吧：‘你好，我想点杯啤酒。’ 酒保：‘你好，你想点杯啤酒。’ TCP：‘是的，我确认我想点杯啤酒。’",
    "世界上最遥远的距离，是你在 <code>FIN_WAIT_2</code>，我却忘了 <code>close()</code> 永远卡在 <code>CLOSE_WAIT</code>。",
    "为什么程序员在 <code>127.0.0.1</code> 总能感到安心？因为 There is no place like <code>127.0.0.1</code>！",
    "只要遇到查不出来的玄学网络故障……八成又是 <code>DNS 缓存</code> 在作怪！"
  ];

  function buildAvatarSVG() {
    return (
      '<svg class="cp-svg" viewBox="0 0 64 64" width="52" height="52" fill="none">' +
        '<line x1="32" y1="5" x2="32" y2="13" stroke="#A599FF" stroke-width="2.5" stroke-linecap="round"/>' +
        '<circle id="cp-ant-bulb" cx="32" cy="5" r="3.5" fill="#BEF264"/>' +
        '<rect x="8" y="13" width="48" height="42" rx="14" fill="#1E2436" stroke="#A599FF" stroke-width="2.2"/>' +
        '<rect x="14" y="19" width="36" height="26" rx="9" fill="#0B0F1A" stroke="rgba(190,242,100,0.3)" stroke-width="1.2"/>' +
        '<g id="cp-eyes-group">' +
          '<circle class="cp-pupil" cx="24" cy="31" r="3.8" fill="#BEF264"/>' +
          '<circle class="cp-pupil" cx="40" cy="31" r="3.8" fill="#BEF264"/>' +
        "</g>" +
        '<path id="cp-mouth" d="M 27 39 Q 32 42.5 37 39" stroke="#BEF264" stroke-width="2" stroke-linecap="round" fill="none"/>' +
        '<rect x="4" y="27" width="4" height="12" rx="2" fill="#6D5CE7"/>' +
        '<rect x="56" y="27" width="4" height="12" rx="2" fill="#6D5CE7"/>' +
      "</svg>"
    );
  }

  DSL.Companion = (function () {
    var podEl, eyesEl, mouthEl, bulbEl, avatarWrap, tagEl, speechEl, modeBtn;
    var currentMood = "guide", currentRoute = "osi-stack/encap", subtitleMode = false, minimized = false, jokeIdx = 0;

    function wrapBouncyHtml(html, stepMs) {
      var tokens = String(html || "").match(/<[^>]+>|&[a-zA-Z0-9#]+;|[\s\S]/g) || [];
      var ms = stepMs || 13, charIdx = 0, out = "";
      for (var i = 0; i < tokens.length; i++) {
        var tk = tokens[i];
        if (tk.charAt(0) === "<" || tk === " " || tk === "\t" || tk === "\n") out += tk;
        else {
          out += '<span class="cp-char" style="--cd:' + (Math.min(charIdx, 52) * ms) + 'ms">' + tk + "</span>";
          charIdx++;
        }
      }
      return out;
    }

    function init() {
      var root = typeof document !== "undefined" && document.getElementById("companion-root");
      if (!root) return;
      root.innerHTML =
        '<aside id="companion-pod" class="companion-pod" aria-label="封包精灵对话框">' +
          '<div class="cp-topbar" id="cp-drag-bar" title="按住可任意拖动对话框位置">' +
            '<div class="cp-agent-id"><span class="cp-live-dot"></span><span>' + wrapBouncyHtml("PKT-01 · 封包精灵", 22) + '</span><span class="cp-context-tag" id="cp-tag">实时抓包</span></div>' +
            '<div class="cp-win-btns"><button type="button" class="cp-icon-btn" id="cp-mode-btn">🎬 字幕</button><button type="button" class="cp-icon-btn" id="cp-min-btn">－</button></div>' +
          "</div>" +
          '<div class="cp-body">' +
            '<div class="cp-avatar-wrap" id="cp-avatar" title="戳我试试彩蛋 / 最小化时点击展开">' + buildAvatarSVG() + "</div>" +
            '<div class="cp-content-col"><div class="cp-speech" id="cp-speech">' + wrapBouncyHtml("正在监听 TCP/IP 协议栈...", 20) + "</div></div>" +
          "</div>" +
          '<div class="cp-footer">' +
            '<button type="button" class="cp-chip" id="cp-btn-aha">💡 一句话秒懂</button>' +
            '<button type="button" class="cp-chip chip-danger" id="cp-btn-trap">⚡ 触发故障/攻防</button>' +
            '<button type="button" class="cp-chip" id="cp-btn-quiz">🎯 考考我</button>' +
          "</div>" +
        "</aside>";

      podEl = document.getElementById("companion-pod");
      eyesEl = document.getElementById("cp-eyes-group");
      mouthEl = document.getElementById("cp-mouth");
      bulbEl = document.getElementById("cp-ant-bulb");
      avatarWrap = document.getElementById("cp-avatar");
      tagEl = document.getElementById("cp-tag");
      speechEl = document.getElementById("cp-speech");
      modeBtn = document.getElementById("cp-mode-btn");
      if (!podEl) return;

      _bindDragging();
      _bindControls();
      _bindEyeTracking();
      _bindEvents();
    }

    function setMood(mood) {
      currentMood = mood || "guide";
      if (!podEl || !eyesEl || !mouthEl || !bulbEl) return;
      podEl.classList.remove("mood-warn", "mood-party", "mood-eureka");
      if (mood === "warn" || mood === "party" || mood === "eureka") podEl.classList.add("mood-" + mood);
      if (avatarWrap && avatarWrap.classList) { avatarWrap.classList.remove("cp-avatar-bounce"); void avatarWrap.offsetWidth; avatarWrap.classList.add("cp-avatar-bounce"); }

      if (mood === "warn") {
        bulbEl.setAttribute("fill", "#FB7185");
        eyesEl.innerHTML = '<text x="24" y="35" text-anchor="middle" fill="#FB7185" font-size="14" font-weight="900" font-family="monospace">!</text><text x="40" y="35" text-anchor="middle" fill="#FB7185" font-size="14" font-weight="900" font-family="monospace">!</text>';
        mouthEl.setAttribute("d", "M 26 41 Q 32 36.5 38 41"); mouthEl.setAttribute("stroke", "#FB7185");
      } else if (mood === "eureka") {
        bulbEl.setAttribute("fill", "#BEF264");
        eyesEl.innerHTML = '<text x="24" y="35" text-anchor="middle" fill="#BEF264" font-size="13" font-weight="900">✦</text><text x="40" y="35" text-anchor="middle" fill="#BEF264" font-size="13" font-weight="900">✦</text>';
        mouthEl.setAttribute("d", "M 25 38 Q 32 44 39 38"); mouthEl.setAttribute("stroke", "#BEF264");
      } else if (mood === "party") {
        bulbEl.setAttribute("fill", "#34D399");
        eyesEl.innerHTML = '<path d="M 20 32 Q 24 27 28 32" stroke="#BEF264" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="M 36 32 Q 40 27 44 32" stroke="#BEF264" stroke-width="2.4" stroke-linecap="round" fill="none"/>';
        mouthEl.setAttribute("d", "M 25 38 Q 32 45 39 38"); mouthEl.setAttribute("stroke", "#34D399");
      } else if (mood === "think") {
        bulbEl.setAttribute("fill", "#A599FF");
        eyesEl.innerHTML = '<rect x="19" y="29" width="10" height="3.2" rx="1.5" fill="#A599FF"/><rect x="35" y="29" width="10" height="3.2" rx="1.5" fill="#A599FF"/>';
        mouthEl.setAttribute("d", "M 27 39 L 37 39"); mouthEl.setAttribute("stroke", "#A599FF");
      } else if (mood === "dizzy") {
        bulbEl.setAttribute("fill", "#FBBF24");
        eyesEl.innerHTML = '<text x="24" y="35" text-anchor="middle" fill="#FBBF24" font-size="12.5" font-weight="900" font-family="monospace">@</text><text x="40" y="35" text-anchor="middle" fill="#FBBF24" font-size="12.5" font-weight="900" font-family="monospace">@</text>';
        mouthEl.setAttribute("d", "M 26 40 Q 29 37 32 40 T 38 40"); mouthEl.setAttribute("stroke", "#FBBF24");
      } else {
        bulbEl.setAttribute("fill", "#BEF264");
        eyesEl.innerHTML = '<circle class="cp-pupil" cx="24" cy="31" r="3.8" fill="#BEF264"/><circle class="cp-pupil" cx="40" cy="31" r="3.8" fill="#BEF264"/>';
        mouthEl.setAttribute("d", "M 27 39 Q 32 42.5 37 39"); mouthEl.setAttribute("stroke", "#BEF264");
      }
    }

    function say(opts) {
      if (!speechEl || !podEl) return;
      if (tagEl) tagEl.textContent = opts.tag || "协议解说";
      setMood(opts.mood || "guide");
      speechEl.classList.remove("instant-reveal");
      speechEl.innerHTML = wrapBouncyHtml(opts.html || "", 13);
    }

    function _bindControls() {
      var minBtn = document.getElementById("cp-min-btn");
      var ahaBtn = document.getElementById("cp-btn-aha");
      var trapBtn = document.getElementById("cp-btn-trap");
      var quizBtn = document.getElementById("cp-btn-quiz");

      if (speechEl && speechEl.addEventListener) speechEl.addEventListener("click", function () { speechEl.classList.add("instant-reveal"); });

      if (modeBtn && modeBtn.addEventListener) {
        modeBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          subtitleMode = !subtitleMode;
          podEl.classList.toggle("subtitle-mode", subtitleMode);
          modeBtn.textContent = subtitleMode ? "💬 卡片" : "🎬 字幕";
          if (subtitleMode) {
            var w = Math.min(740, (global.innerWidth || 1200) - 32);
            podEl.style.left = Math.max(16, Math.round(((global.innerWidth || 1200) - w) / 2)) + "px";
            podEl.style.top = ""; podEl.style.right = "auto"; podEl.style.bottom = "18px";
            say({ tag: "🎬 沉浸字幕坞", mood: "eureka", html: "已切到底部宽屏字幕模式！每点击一步协议抓包或路由状态，这里同步解说核心原理~" });
          } else {
            podEl.style.left = ""; podEl.style.top = ""; podEl.style.right = "24px"; podEl.style.bottom = "22px";
            say({ tag: "💬 精灵对话框", mood: "guide", html: "已切回悬浮对话框模式，想放哪就拖去哪~" });
          }
          DSL.Audio.pop();
        });
      }

      if (minBtn && minBtn.addEventListener) {
        minBtn.addEventListener("click", function (e) {
          e.stopPropagation(); minimized = true; podEl.classList.add("minimized");
          podEl.style.left = ""; podEl.style.top = ""; podEl.style.right = "22px"; podEl.style.bottom = "22px";
          DSL.Audio.pop();
        });
      }

      if (avatarWrap && avatarWrap.addEventListener) {
        avatarWrap.addEventListener("click", function () {
          if (podEl._wasDragged) return;
          if (minimized) { minimized = false; podEl.classList.remove("minimized"); DSL.Audio.pop(); say({ tag: "重连成功", mood: "eureka", html: "TCP <code>SYN+ACK</code>！我回来陪你透视每一跳封包啦~" }); return; }
          var jk = JOKES[jokeIdx++ % JOKES.length];
          DSL.Audio.pop();
          say({ tag: "🎲 机房茶水间", mood: "party", html: jk });
        });
      }

      if (ahaBtn) ahaBtn.addEventListener("click", function () {
        var info = SUBLAB_INSIGHT[currentRoute] || {};
        DSL.Audio.pop();
        say({ tag: "💡 一句话秒懂", mood: "eureka", html: info.aha || "记住分层封装、最长前缀、可靠确认与证书验签四大支柱！" });
      });

      if (trapBtn) trapBtn.addEventListener("click", function () {
        var bugBtn = typeof document !== "undefined" && document.querySelector("#wb-case-bar .bug-btn");
        if (bugBtn && !bugBtn.classList.contains("active")) { bugBtn.click(); return; }
        var info = SUBLAB_INSIGHT[currentRoute] || {};
        DSL.Audio.bug();
        say({ tag: "⚡ 线网高频暗坑", mood: "warn", html: info.trap || "警惕 ARP 欺骗、TCP 队头阻塞、CLOSE_WAIT 泄漏与假证书中间人！" });
      });

      if (quizBtn) quizBtn.addEventListener("click", function () {
        var g = typeof document !== "undefined" && document.getElementById("guess-mount");
        if (g && g.scrollIntoView) { g.scrollIntoView({ behavior: "smooth", block: "center" }); g.classList.add("spotlight-ring"); setTimeout(function () { g.classList.remove("spotlight-ring"); }, 1800); }
        DSL.Audio.pop();
        say({ tag: "🎯 随堂挑战", mood: "eureka", html: "来挑战下方的<strong>「先猜一下」</strong>吧！" });
      });
    }

    function _bindDragging() {
      var dragBar = document.getElementById("cp-drag-bar");
      if (!dragBar || !podEl || !podEl.addEventListener) return;
      var dragging = false, startX = 0, startY = 0, origLeft = 0, origTop = 0, lastX = 0, reversals = 0, lastDir = 0, resetT = null;

      podEl.addEventListener("pointerdown", function (e) {
        if (e.target && e.target.closest && e.target.closest("button")) return;
        if (!minimized && !(e.target && e.target.closest && e.target.closest("#cp-drag-bar"))) return;
        var rect = podEl.getBoundingClientRect();
        dragging = true; podEl._wasDragged = false;
        startX = e.clientX; startY = e.clientY; lastX = e.clientX; reversals = 0;
        origLeft = rect.left; origTop = rect.top;
        podEl.classList.add("is-dragging");
        if (podEl.setPointerCapture && e.pointerId !== undefined) try { podEl.setPointerCapture(e.pointerId); } catch (err) {}
      });

      podEl.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        var dx = e.clientX - startX, dy = e.clientY - startY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) podEl._wasDragged = true;
        var vw = global.innerWidth || 1280, vh = global.innerHeight || 800, rect = podEl.getBoundingClientRect();
        podEl.style.left = Math.max(8, Math.min(vw - rect.width - 8, origLeft + dx)) + "px";
        podEl.style.top = Math.max(60, Math.min(vh - rect.height - 8, origTop + dy)) + "px";
        podEl.style.right = "auto"; podEl.style.bottom = "auto";
        var vx = e.clientX - lastX; lastX = e.clientX;
        podEl.style.transform = "rotate(" + Math.max(-5, Math.min(5, vx * 0.22)).toFixed(1) + "deg)";
        if (Math.abs(vx) > 14) {
          var dir = vx > 0 ? 1 : -1;
          if (lastDir && dir !== lastDir) {
            reversals++; clearTimeout(resetT); resetT = setTimeout(function () { reversals = 0; }, 500);
            if (reversals >= 5 && !minimized) {
              reversals = 0; DSL.Audio.wrong();
              say({ tag: "😵 TTL=0", mood: "dizzy", html: "晃晕啦 <code>@_@</code>！再晃我的 <code>TTL</code> 就要跌到 0 被路由器丢弃啦~" });
            }
          }
          lastDir = dir;
        }
      });

      function endDrag(e) {
        if (!dragging) return;
        dragging = false; podEl.classList.remove("is-dragging"); podEl.style.transform = "";
        if (podEl.releasePointerCapture && e.pointerId !== undefined) try { podEl.releasePointerCapture(e.pointerId); } catch (err) {}
        setTimeout(function () { podEl._wasDragged = false; }, 60);
      }
      podEl.addEventListener("pointerup", endDrag);
      podEl.addEventListener("pointercancel", endDrag);
    }

    function _bindEyeTracking() {
      if (typeof document === "undefined" || !document.addEventListener) return;
      document.addEventListener("pointermove", function (e) {
        if (currentMood !== "guide" || !podEl || !eyesEl) return;
        var r = podEl.getBoundingClientRect();
        if (!r.width) return;
        var ang = Math.atan2(e.clientY - (r.top + 45), e.clientX - (r.left + 38));
        var dist = Math.min(2.4, Math.hypot(e.clientX - (r.left + 38), e.clientY - (r.top + 45)) / 90);
        var ox = Math.cos(ang) * dist, oy = Math.sin(ang) * dist;
        var pupils = eyesEl.querySelectorAll(".cp-pupil");
        if (pupils[0]) { pupils[0].setAttribute("cx", (24 + ox).toFixed(1)); pupils[0].setAttribute("cy", (31 + oy).toFixed(1)); }
        if (pupils[1]) { pupils[1].setAttribute("cx", (40 + ox).toFixed(1)); pupils[1].setAttribute("cy", (31 + oy).toFixed(1)); }
      });
    }

    function _bindEvents() {
      DSL.on("routeChange", function (p) {
        currentRoute = p.routeKey;
        var info = SUBLAB_INSIGHT[p.routeKey] || {};
        if (p.chapterChanged && CHAPTER_INTRO[p.chapter.id]) {
          say({ tag: "第 " + p.chapter.num + " 章导览", mood: "guide", html: CHAPTER_INTRO[p.chapter.id] + (info.enter ? "<br/>↳ <strong>本节重点：</strong>" + info.enter : "") });
        } else {
          say({ tag: "实验切换 · " + p.sublab.title, mood: "guide", html: info.enter || ("进入 <code>" + esc(p.sublab.funcName) + "</code>！") });
        }
      });

      DSL.on("stepChange", function (p) {
        var st = p.step; if (!st) return;
        var badge = "步骤 " + (p.idx + 1) + "/" + p.total + " · L" + (st.line || 1);
        if (st.isBug) { say({ tag: "💥 故障警报 · " + badge, mood: "warn", html: "<strong>" + esc(st.title) + "</strong><br/>" + esc(st.detail) }); return; }
        var isLast = p.idx === p.total - 1 && p.total > 1;
        say({ tag: (isLast ? "✨ 传输完成 · " : "抓包追踪 · ") + badge, mood: isLast ? "eureka" : "think", html: "<strong>" + esc(st.title) + "</strong>：" + esc(st.detail) });
      });

      DSL.on("playToggle", function (p) {
        say(p.playing
          ? { tag: "▶ 自动抓包中", mood: "think", html: "正在演进网络分组流转步骤，按 <kbd>Space</kbd> 可随时定格剖析！" }
          : { tag: "⏸ 定格剖析", mood: "guide", html: "已停在第 <strong>" + (p.idx + 1) + "</strong> 步，可用 <kbd>←</kbd><kbd>→</kbd> 前后单步微调。" });
      });

      DSL.on("speedChange", function (p) {
        say({ tag: "⏱ 倍速 " + p.speed + "×", mood: "guide", html: "已切换至 <code>" + p.speed + "×</code> 播放倍速。" });
      });

      DSL.on("toolbarAction", function (p) {
        var st = p.step;
        if (p.isBugBtn || (st && st.isBug)) say({ tag: "💥 故障与攻击模拟", mood: "warn", html: st ? ("<strong>" + esc(st.title) + "</strong> — " + esc(st.detail)) : esc(p.label) });
        else say({ tag: "🧪 工况切换 · " + p.label, mood: "eureka", html: st ? ("已载入「<strong>" + esc(p.label) + "</strong>」：" + esc(st.title)) : esc(p.label) });
      });

      DSL.on("skeletonToggle", function (p) {
        say({ tag: p.skeletonMode ? "📝 协议填空骨架" : "🔓 完整实现", mood: p.skeletonMode ? "think" : "eureka", html: p.skeletonMode ? "核心逻辑已隐藏为 <code>// TODO</code>，试试自己推导关键协议字段！" : "已恢复完整协议状态机！" });
      });

      DSL.on("copyCode", function (p) {
        say({ tag: "📋 伪代码已复制", mood: "eureka", html: "<code>" + esc(p.sublab.fileName) + "</code> 已复制！配合 Wireshark / tcpdump 抓包观察体验更佳~" });
      });

      DSL.on("quizAttempt", function (p) {
        say(p.correct
          ? { tag: "🎉 一击必中！", mood: "party", html: "<strong>" + esc(p.feedback) + "</strong>" + (p.chapterCleared ? "<br/>🏆 本章全部实验已通关！" : "") }
          : { tag: "🤔 差一点！", mood: "think", html: "<strong>" + esc(p.feedback) + "</strong>" });
      });

      DSL.on("topAction", function (p) {
        say({ tag: p.tag || "控制台", mood: p.mood || "guide", html: p.html || "" });
      });
    }

    return { init: init, say: say, wrapBouncyHtml: wrapBouncyHtml };
  })();
})(window);
