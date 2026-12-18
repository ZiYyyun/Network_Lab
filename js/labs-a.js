/* ═══════════════════════════════════════════════════════════════
   Computer Networks Interactive Lab — Labs Module A (Ch 01 - 04)
   ═══════════════════════════════════════════════════════════════ */
(function (DSL) {
  "use strict";
  var SVG = DSL.SVG;

  function makeBtn(label, extraClass, onClick) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = extraClass === "danger" ? "case-pill bug-btn" : (extraClass === "primary" ? "run-custom-btn" : "case-pill");
    b.innerHTML = label;
    b.addEventListener("click", function () {
      if (onClick) onClick(b);
    });
    return b;
  }

  function makeTag(text) {
    var s = document.createElement("span");
    s.className = "mono";
    s.style.cssText = "font-size:11.5px;font-weight:700;color:var(--text-sec);";
    s.textContent = text;
    return s;
  }

  /* ═══════════════════════════════════════════════════════════════
     LAB 1-1: L7→L2 逐层封装与解封装 (osi-stack/encap) — 8 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["osi-stack/encap"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeTag("Payload:"));
        var inp = document.createElement("input");
        inp.type = "text";
        inp.value = "GET /api/user";
        inp.style.width = "128px";
        inp.className = "lab-inp";
        bar.appendChild(inp);

        bar.appendChild(makeBtn("📦 重新封装演示", "primary", function () {
          var txt = (inp.value || "GET /api/user").trim().slice(0, 18);
          pl.loadSteps(buildSteps(txt), true);
        }));
      },
      renderCanvas: function (st, step) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:14px;";

        var row = document.createElement("div");
        row.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:12px;background:rgba(109,92,231,0.06);border:1px solid var(--border);";
        row.innerHTML =
          '<div style="font-size:12px;font-weight:700;color:var(--lavender);">' + (st.phaseLabel || "协议栈封装") + '</div>' +
          '<div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);">PDU 总长度: <strong style="color:var(--text-main);">' + st.totalBytes + ' B</strong> · 当前所在层: <strong style="color:var(--emerald);">' + st.layer + '</strong></div>';
        wrap.appendChild(row);

        // Nested Russian-doll packet bar with FLIP + Appear/Pop
        var box = document.createElement("div");
        box.style.cssText = "display:flex;align-items:stretch;justify-content:center;gap:4px;padding:18px 12px;border-radius:14px;background:var(--bg-card);border:1.5px solid var(--border-strong);min-height:86px;flex-wrap:wrap;";
        var layers = st.headers || [];
        layers.forEach(function (h) {
          var seg = document.createElement("div");
          seg.setAttribute("data-flip-id", "hdr-" + h.id);
          seg.setAttribute("data-ghost-label", h.label);
          seg.style.cssText =
            "padding:8px 11px;border-radius:9px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:3px;border:1.5px solid " + h.border + ";background:" + h.bg + ";color:" + h.color + ";box-shadow:0 3px 10px rgba(0,0,0,0.05);";
          seg.innerHTML =
            '<span style="font-family:var(--font-mono);font-size:10px;font-weight:800;letter-spacing:.03em;">' + h.tag + '</span>' +
            '<span style="font-size:11px;font-weight:700;">' + h.label + '</span>' +
            '<span style="font-family:var(--font-mono);font-size:10px;opacity:.78;">' + h.bytes + 'B</span>';
          box.appendChild(seg);
        });
        wrap.appendChild(box);

        // Wire visualization when at L1
        var wire = document.createElement("div");
        wire.style.cssText = "padding:10px 14px;border-radius:10px;background:#0f172a;color:#e2e8f0;font-family:var(--font-mono);font-size:11.5px;display:flex;align-items:center;justify-content:space-between;gap:12px;";
        wire.innerHTML =
          '<span style="color:#94a3b8;">L1 物理链路:</span>' +
          '<span style="color:#bef264;letter-spacing:.08em;">' + (st.wireBits || "等待封装完成后调制成比特流发送...") + '</span>' +
          '<span style="color:#38bdf8;">' + (st.nodeSide || "Host A (发送栈)") + '</span>';
        wrap.appendChild(wire);

        return wrap;
      }
    });

    function buildSteps(payloadText) {
      var pLen = Math.max(12, payloadText.length + 14);
      var hData = { id: "l7", tag: "L7 DATA", label: payloadText, bytes: pLen, bg: "rgba(16,185,129,0.14)", border: "#10b981", color: "#065f46" };
      var hTcp  = { id: "l4", tag: "L4 TCP", label: "Src:54321 Dst:443", bytes: 20, bg: "rgba(109,92,231,0.14)", border: "#6d5ce7", color: "#4c1d95" };
      var hIp   = { id: "l3", tag: "L3 IP", label: "10.0.0.2→93.184.216.34", bytes: 20, bg: "rgba(14,165,233,0.14)", border: "#0ea5e9", color: "#075985" };
      var hMac  = { id: "l2h", tag: "L2 MAC", label: "AA:01→FF:GW", bytes: 14, bg: "rgba(245,158,11,0.16)", border: "#f59e0b", color: "#92400e" };
      var hFcs  = { id: "l2t", tag: "L2 FCS", label: "CRC-32", bytes: 4, bg: "rgba(245,158,11,0.22)", border: "#d97706", color: "#78350f" };

      return [
        {
          line: 1, skelLine: 1,
          title: "1. L7 生成应用层 HTTP 报文",
          detail: "浏览器把请求 \"" + payloadText + "\" 生成原始应用层数据载荷（Data），此时还未绑定端口与 IP。",
          vars: { layer: "L7 应用层", PDU: "Message", size: pLen + "B" },
          state: { phaseLabel: "发送端自顶向下 · L7 生成载荷", layer: "L7", totalBytes: pLen, headers: [hData], nodeSide: "Host A (发送栈)" }
        },
        {
          line: 2, skelLine: 2,
          title: "2. L4 传输层加穿 TCP 头部",
          detail: "传输层加上 20B TCP 首部（源端口 54321、目的端口 443、Seq/Ack），此时 PDU 称为报文段（Segment）。",
          vars: { layer: "L4 传输层", PDU: "Segment", dport: 443 },
          state: { phaseLabel: "发送端 · L4 封装 TCP Segment", layer: "L4", totalBytes: pLen + 20, headers: [hTcp, hData], nodeSide: "Host A (发送栈)" }
        },
        {
          line: 3, skelLine: 3,
          title: "3. L3 网络层加穿 IP 头部",
          detail: "网络层添加 20B IPv4 头部（源/目的 IP、TTL=64、协议号=6），PDU 变身 IP 分组（Packet）。",
          vars: { layer: "L3 网络层", PDU: "Packet", TTL: 64 },
          state: { phaseLabel: "发送端 · L3 封装 IP Packet", layer: "L3", totalBytes: pLen + 40, headers: [hIp, hTcp, hData], nodeSide: "Host A (发送栈)" }
        },
        {
          line: 4, skelLine: 4,
          title: "4. L2 链路层加 MAC 帧头与 FCS 帧尾",
          detail: "链路层在前后包裹 14B 以太网帧头（下一跳网关 MAC）和 4B 尾部 CRC-32 FCS 校验码，形成 Frame。",
          vars: { layer: "L2 数据链路层", PDU: "Frame", FCS: "0x9A4F10E2" },
          state: { phaseLabel: "发送端 · L2 封装 Ethernet Frame", layer: "L2", totalBytes: pLen + 58, headers: [hMac, hIp, hTcp, hData, hFcs], nodeSide: "Host A (网卡出口)" }
        },
        {
          line: 5, skelLine: 5,
          title: "5. L1 物理层调制并沿网线/光纤发射",
          detail: "网卡 PHY 芯片把整个 Frame 编码成 0101 电/光脉冲信号穿过网线与多跳路由器抵达服务器。",
          vars: { layer: "L1 物理层", PDU: "Bits", medium: "Ethernet/Fiber" },
          state: { phaseLabel: "物理层传输 · 比特流跨越链路", layer: "L1", totalBytes: pLen + 58, headers: [hMac, hIp, hTcp, hData, hFcs], wireBits: "10110100 01101011 11001001 00110101 [TX → RX]", nodeSide: "在途信道 → Host B" }
        },
        {
          line: 6, skelLine: 5,
          title: "6. 接收端 L2 核验 FCS 并剥离 MAC 头尾",
          detail: "目标主机网卡收到比特流后重算 CRC-32 匹配通过，剥去以太网头尾，把内部 IP Packet 上交内核协议栈。",
          vars: { layer: "L2 接收解封装", FCS_Check: "OK" },
          state: { phaseLabel: "接收端自底向上 · 剥离 L2 Frame", layer: "L2→L3", totalBytes: pLen + 40, headers: [hIp, hTcp, hData], wireBits: "CRC 校验通过 ✓ MAC 头尾已剥除", nodeSide: "Host B (接收栈)" }
        },
        {
          line: 7, skelLine: 5,
          title: "7. 接收端 L3 校验目的 IP 并剥离 IP 头",
          detail: "确认目的 IP 正是本机且协议号=6（TCP），剥去 20B IP 首部，把 Segment 递交给 L4。",
          vars: { layer: "L3 接收解封装", proto: "6 (TCP)" },
          state: { phaseLabel: "接收端 · 剥离 L3 IP Header", layer: "L3→L4", totalBytes: pLen + 20, headers: [hTcp, hData], wireBits: "IP 匹配本机 ✓ 上交 TCP 协议栈", nodeSide: "Host B (接收栈)" }
        },
        {
          line: 8, skelLine: 5,
          title: "8. 接收端 L4 依据 Port=443 递送应用层",
          detail: "TCP 剥去 20B 头部、确认序列号后，将完好无损的 \"" + payloadText + "\" 唤醒并送入监听 443 端口的进程缓冲区！",
          vars: { layer: "L7 交付", deliveredPort: 443 },
          telemetry: { alert: false, text: "✓ 端到端精准递送：L7 收发数据完全比特一致！" },
          state: { phaseLabel: "接收端 · 剥离 L4 并交付应用程序", layer: "L7", totalBytes: pLen, headers: [hData], wireBits: "Socket fd(443) 读出完整 HTTP 请求!", nodeSide: "Host B (App 进程)" }
        }
      ];
    }

    player.loadSteps(buildSteps("GET /api/user"));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 1-2: 输入 URL 到页面渲染全景 (osi-stack/url) — 6 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["osi-stack/url"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("🧊 冷启动 (无缓存)", "primary", function () {
          pl.loadSteps(buildSteps(false), true);
        }));
        bar.appendChild(makeBtn("⚡ 命中缓存 + Keep-Alive", "", function () {
          pl.loadSteps(buildSteps(true), true);
        }));
      },
      renderCanvas: function (st) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:14px;";

        var svg = SVG.el("svg", { viewBox: "0 0 720 195", class: "mem-svg", style: "width:100%;height:195px;" });
        svg.appendChild(SVG.defs());

        var nodes = [
          { id: "br", x: 75,  y: 95, title: "Browser", sub: "10.0.0.2" },
          { id: "dn", x: 245, y: 48, title: "Local DNS", sub: "UDP 53" },
          { id: "sv", x: 455, y: 95, title: "Edge Server", sub: "93.184.216.34:443" },
          { id: "dm", x: 640, y: 95, title: "DOM Tree", sub: "60fps Paint" }
        ];
        var links = [
          { x1: 120, y1: 82, x2: 198, y2: 56, id: "dns", lbl: st.dnsSkip ? "Cache HIT" : "DNS Query" },
          { x1: 122, y1: 95, x2: 392, y2: 95, id: "net", lbl: st.linkLbl || "TCP + TLS + HTTP/2" },
          { x1: 518, y1: 95, x2: 592, y2: 95, id: "dom", lbl: "HTML/CSS" }
        ];

        links.forEach(function (lk) {
          var active = st.activeLink === lk.id;
          var cls = active ? "svg-flow-edge" : "";
          var col = active ? "#6d5ce7" : "#cbd5e1";
          svg.appendChild(SVG.el("line", {
            x1: lk.x1, y1: lk.y1, x2: lk.x2, y2: lk.y2,
            stroke: col, "stroke-width": active ? "3" : "2", class: cls,
            "marker-end": active ? "url(#arr-lav)" : "url(#arr-muted)"
          }));
          svg.appendChild(SVG.el("text", {
            x: (lk.x1 + lk.x2) / 2, y: (lk.y1 + lk.y2) / 2 - 9,
            "text-anchor": "middle", "font-size": "10", "font-family": "var(--font-mono)",
            fill: active ? "#6d5ce7" : "#64748b", "font-weight": active ? "700" : "500"
          }, lk.lbl));
        });

        nodes.forEach(function (n) {
          var act = st.activeNode === n.id;
          var done = (st.doneNodes || []).indexOf(n.id) !== -1;
          var fill = act ? "rgba(109,92,231,0.14)" : (done ? "rgba(190,242,100,0.22)" : "#ffffff");
          var stroke = act ? "#6d5ce7" : (done ? "#84cc16" : "#cbd5e1");
          if (act) {
            svg.appendChild(SVG.el("rect", {
              x: n.x - 54, y: n.y - 29, width: 108, height: 58, rx: 14,
              fill: "none", stroke: "#6d5ce7", "stroke-width": "2", class: "svg-node-halo"
            }));
          }
          svg.appendChild(SVG.el("rect", {
            x: n.x - 50, y: n.y - 25, width: 100, height: 50, rx: 11,
            fill: fill, stroke: stroke, "stroke-width": act ? "2.5" : "1.6"
          }));
          svg.appendChild(SVG.el("text", {
            x: n.x, y: n.y - 3, "text-anchor": "middle", "font-size": "12",
            "font-weight": "700", fill: "#0f172a"
          }, n.title));
          svg.appendChild(SVG.el("text", {
            x: n.x, y: n.y + 14, "text-anchor": "middle", "font-size": "10",
            "font-family": "var(--font-mono)", fill: "#64748b"
          }, n.sub));
        });

        wrap.appendChild(svg);

        // RTT timeline bar
        var rtt = document.createElement("div");
        rtt.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-radius:10px;background:rgba(190,242,100,0.14);border:1px solid rgba(132,204,22,0.45);font-size:12px;";
        rtt.innerHTML =
          '<span><strong>阶段耗时累计:</strong> <span style="font-family:var(--font-mono);color:var(--lavender);">' + st.rttCost + '</span></span>' +
          '<span style="color:var(--text-muted);">' + st.summary + '</span>';
        wrap.appendChild(rtt);
        return wrap;
      }
    });

    function buildSteps(cached) {
      if (cached) {
        return [
          {
            line: 1, skelLine: 1,
            title: "1. 命中浏览器 DNS 缓存 (0 RTT)",
            detail: "URL 域名在本地缓存 TTL 有效期内，毫秒级直接拿到 93.184.216.34，省去全网 DNS 往返。",
            vars: { cache: "HIT", rtt: "0 ms" },
            state: { activeNode: "br", doneNodes: ["dn"], activeLink: "dns", dnsSkip: true, linkLbl: "Keep-Alive Reuse", rttCost: "0 RTT", summary: "DNS 本地直接命中!" }
          },
          {
            line: 4, skelLine: 4,
            title: "2. 复用连接池 TCP+TLS 并发送 HTTP GET",
            detail: "无需重建三次握手与 TLS 握手，直接在已建立的加密 H2 管道发出 GET /index.html。",
            vars: { tcp: "REUSED", tls: "SESSION_RESUMED", rtt: "+1 RTT" },
            state: { activeNode: "sv", doneNodes: ["br", "dn"], activeLink: "net", dnsSkip: true, linkLbl: "GET /index.html", rttCost: "1 RTT (仅应用请求)", summary: "跳过 2 RTT 握手延迟!" }
          },
          {
            line: 6, skelLine: 4,
            title: "3. 解析 HTML 构建 DOM/CSSOM 并光栅化渲染",
            detail: "服务端极速返回 200 OK，浏览器构建渲染树、布局排版并将像素绘制到屏幕。",
            vars: { status: "200 OK", firstPaint: "极快" },
            telemetry: { alert: false, text: "✓ 缓存命中 + 连接复用将网络开销压缩到极致 1 RTT！" },
            state: { activeNode: "dm", doneNodes: ["br", "dn", "sv"], activeLink: "dom", dnsSkip: true, linkLbl: "HTTP/2 Stream", rttCost: "Total 1 RTT", summary: "首屏渲染完成" }
          }
        ];
      }
      return [
        {
          line: 1, skelLine: 1,
          title: "1. DNS 解析：把 lab.dev 翻译成 IP",
          detail: "本地缓存未命中，浏览器向本地 DNS 解析器发起查询，经 Root→TLD→权威服务器拿到 93.184.216.34。",
          vars: { query: "lab.dev", result: "93.184.216.34" },
          state: { activeNode: "dn", doneNodes: ["br"], activeLink: "dns", rttCost: "1~N RTT (DNS)", summary: "先找到服务器在哪" }
        },
        {
          line: 2, skelLine: 2,
          title: "2. TCP 三次握手建立可靠字节通道",
          detail: "客户端与 93.184.216.34:443 交互 SYN → SYN+ACK → ACK，内核态分配收发缓冲区。",
          vars: { port: 443, state: "ESTABLISHED" },
          state: { activeNode: "sv", doneNodes: ["br", "dn"], activeLink: "net", linkLbl: "TCP SYN / SYN+ACK / ACK", rttCost: "+1 RTT (TCP)", summary: "传输层通道打通" }
        },
        {
          line: 3, skelLine: 3,
          title: "3. TLS 1.3 1-RTT 安全握手",
          detail: "校验 CA 数字证书并利用 ECDHE KeyShare 协商 AES-GCM 对称密钥，保护后续 HTTP 报文防窃听。",
          vars: { protocol: "TLS 1.3", cipher: "AES_128_GCM" },
          state: { activeNode: "sv", doneNodes: ["br", "dn"], activeLink: "net", linkLbl: "TLS 1.3 ECDHE", rttCost: "+1 RTT (TLS 1.3)", summary: "加密隧道建立完成" }
        },
        {
          line: 4, skelLine: 4,
          title: "4. 发送加密 HTTP GET 请求",
          detail: "浏览器把 HTTP/2 请求头压缩后打包在 TLS Record 中发往边缘服务器。",
          vars: { method: "GET", path: "/index.html" },
          state: { activeNode: "sv", doneNodes: ["br", "dn"], activeLink: "net", linkLbl: "HTTP/2 GET", rttCost: "+0.5 RTT", summary: "请求已抵达服务器" }
        },
        {
          line: 5, skelLine: 4,
          title: "5. 服务端路由处理并响应 200 OK",
          detail: "服务器生成 HTML 文档并分块发回客户端，携带 Content-Type 与缓存控制头。",
          vars: { status: 200, bytes: "42 KB" },
          state: { activeNode: "br", doneNodes: ["dn", "sv"], activeLink: "net", linkLbl: "HTTP 200 OK", rttCost: "+0.5 RTT", summary: "收到 HTML 字节流" }
        },
        {
          line: 6, skelLine: 4,
          title: "6. 解析 HTML/CSS/JS 并绘制首屏像素",
          detail: "浏览器解析 DOM 树与 CSSOM，合并成 Render Tree 后经过 Layout 与 Paint 完成显示。",
          vars: { domNodes: 148, status: "Rendered" },
          telemetry: { alert: false, text: "✓ 冷启动共经历 DNS + 1 RTT(TCP) + 1 RTT(TLS) + 1 RTT(HTTP)！" },
          state: { activeNode: "dm", doneNodes: ["br", "dn", "sv"], activeLink: "dom", linkLbl: "H2 Stream", rttCost: "Total ~4 RTT", summary: "页面完美渲染呈现" }
        }
      ];
    }

    player.loadSteps(buildSteps(false));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 2-1: ARP 广播寻址与欺骗投毒 (link-layer/arp) — 8 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["link-layer/arp"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("📡 正常 ARP 寻址", "primary", function () {
          pl.loadSteps(buildSteps(false), true);
        }));
        bar.appendChild(makeBtn("💥 触发 ARP 欺骗投毒", "danger", function () {
          pl.loadSteps(buildSteps(true), true);
        }));
      },
      renderCanvas: function (st, step) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:12px;";

        var svg = SVG.el("svg", { viewBox: "0 0 720 190", class: "mem-svg", style: "width:100%;height:190px;" });
        svg.appendChild(SVG.defs());

        var hosts = [
          { id: "pc",  x: 110, y: 115, title: "Victim Host", sub: "192.168.1.10 / AA:10" },
          { id: "gw",  x: 360, y: 50,  title: "Gateway",     sub: "192.168.1.1 / GW:00:11" },
          { id: "att", x: 610, y: 115, title: "Attacker",    sub: "192.168.1.66 / EVIL:66:99" }
        ];

        if (st.broadcast) {
          svg.appendChild(SVG.el("line", {
            x1: 185, y1: 98, x2: 295, y2: 64, stroke: "#6d5ce7", "stroke-width": "2.8",
            class: "svg-flow-edge", "marker-end": "url(#arr-lav)"
          }));
          svg.appendChild(SVG.el("line", {
            x1: 195, y1: 115, x2: 525, y2: 115, stroke: "#6d5ce7", "stroke-width": "2.2",
            "stroke-dasharray": "5 4", "marker-end": "url(#arr-lav)"
          }));
          svg.appendChild(SVG.el("text", { x: 350, y: 136, "text-anchor": "middle", "font-size": "10", fill: "#6d5ce7", "font-family": "var(--font-mono)", "font-weight": "700" },
            "Broadcast FF:FF:FF:FF:FF:FF: Who has 192.168.1.1?"));
        } else if (st.unicastGw) {
          svg.appendChild(SVG.el("line", {
            x1: 295, y1: 64, x2: 185, y2: 98, stroke: "#84cc16", "stroke-width": "3",
            class: "svg-flow-edge", "marker-end": "url(#arr-lime)"
          }));
          svg.appendChild(SVG.el("text", { x: 205, y: 66, "text-anchor": "middle", "font-size": "10", fill: "#4d7c0f", "font-family": "var(--font-mono)", "font-weight": "700" },
            "Unicast Reply: 1.1 is GW:00:11"));
        } else if (st.spoof) {
          svg.appendChild(SVG.el("line", {
            x1: 525, y1: 115, x2: 195, y2: 115, stroke: "#f43f5e", "stroke-width": "3.2",
            class: "svg-flow-edge", "marker-end": "url(#arr-rose)"
          }));
          svg.appendChild(SVG.el("text", { x: 360, y: 105, "text-anchor": "middle", "font-size": "10.5", fill: "#e11d48", "font-family": "var(--font-mono)", "font-weight": "800" },
            "💥 伪造 Gratuitous ARP: 192.168.1.1 is EVIL:66:99!"));
        }

        hosts.forEach(function (h) {
          var isEvil = h.id === "att" && st.spoof;
          var act = st.focusNode === h.id;
          svg.appendChild(SVG.el("rect", {
            x: h.x - 82, y: h.y - 28, width: 164, height: 56, rx: 12,
            fill: isEvil ? "rgba(244,63,94,0.14)" : (act ? "rgba(109,92,231,0.12)" : "#ffffff"),
            stroke: isEvil ? "#f43f5e" : (act ? "#6d5ce7" : "#cbd5e1"),
            "stroke-width": (isEvil || act) ? "2.4" : "1.5"
          }));
          svg.appendChild(SVG.el("text", { x: h.x, y: h.y - 5, "text-anchor": "middle", "font-size": "12", "font-weight": "700", fill: isEvil ? "#be123c" : "#0f172a" }, h.title));
          svg.appendChild(SVG.el("text", { x: h.x, y: h.y + 13, "text-anchor": "middle", "font-size": "9.5", "font-family": "var(--font-mono)", fill: "#64748b" }, h.sub));
        });
        wrap.appendChild(svg);

        // ARP Cache Table
        var card = document.createElement("div");
        card.style.cssText = "padding:10px 14px;border-radius:11px;background:var(--bg-card);border:1.5px solid " + (step.isBug ? "var(--rose)" : "var(--border-strong)") + ";display:flex;align-items:center;justify-content:space-between;font-family:var(--font-mono);font-size:12px;";
        card.innerHTML =
          '<span><strong>Victim ARP Cache</strong> [192.168.1.1] →</span>' +
          '<span data-flip-id="arp-mac" data-ghost-label="' + st.cachedMac + '" style="padding:4px 10px;border-radius:7px;font-weight:800;background:' + (step.isBug ? "rgba(244,63,94,0.14)" : "rgba(190,242,100,0.28)") + ';color:' + (step.isBug ? "#be123c" : "#3f6212") + ';">' + st.cachedMac + '</span>';
        wrap.appendChild(card);

        return wrap;
      }
    });

    function buildSteps(withSpoof) {
      var steps = [
        {
          line: 1, skelLine: 1,
          title: "1. 查本地 ARP 缓存表 → MISS",
          detail: "主机 192.168.1.10 想把跨网流量发给默认网关 192.168.1.1，但本地 ARP Cache 还没有它的 MAC 记录。",
          vars: { targetIP: "192.168.1.1", arpCache: "MISS" },
          state: { focusNode: "pc", cachedMac: "<空 MISS>" }
        },
        {
          line: 3, skelLine: 3,
          title: "2. 发送全 F 二层广播 ARP Request",
          detail: "主机向局域网所有设备吼一嗓子（目的 MAC FF:FF:FF:FF:FF:FF）：谁是 192.168.1.1？请告诉 192.168.1.10！",
          vars: { dstMAC: "FF:FF:FF:FF:FF:FF", op: "ARP Request" },
          state: { focusNode: "pc", broadcast: true, cachedMac: "<等待应答...>" }
        },
        {
          line: 4, skelLine: 4,
          title: "3. 网关单播回复自己的真实 MAC",
          detail: "只有网关认领了 192.168.1.1，单播回传 ARP Reply：我的物理地址是 GW:00:11。",
          vars: { replyFrom: "GW:00:11", op: "ARP Reply" },
          state: { focusNode: "gw", unicastGw: true, cachedMac: "GW:00:11" }
        },
        {
          line: 5, skelLine: 4,
          title: "4. 写入合法 ARP 缓存表项",
          detail: "Victim 主机把 192.168.1.1 -> GW:00:11 写入本地缓存，随后流量正常发往网关出海。",
          vars: { arpCache_1_1: "GW:00:11" },
          state: { focusNode: "pc", cachedMac: "GW:00:11 (安全)" }
        }
      ];

      if (withSpoof) {
        steps.push({
          line: 8, isBug: true,
          title: "5. 💥 ARP 欺骗投毒：无认证直接覆盖缓存！",
          detail: "攻击者向 Victim 不断发送伪造的无请求 ARP Reply（声称 192.168.1.1 在 EVIL:66:99）。经典 ARP 无状态不验签，直接覆写缓存导致全量出网流量被中间人截获！",
          vars: { attackerMAC: "EVIL:66:99", victimGatewayMAC: "EVIL:66:99 💥" },
          telemetry: { alert: true, text: "💥 警告：网关 ARP 记录已被恶意篡改为 EVIL:66:99，全流量正流向攻击者！" },
          state: { focusNode: "att", spoof: true, cachedMac: "EVIL:66:99 (已投毒!)" }
        });
      }
      return steps;
    }

    player.loadSteps(buildSteps(true));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 2-2: 交换机 MAC 自学习与转发 (link-layer/switch) — 8 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["link-layer/switch"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("🔄 完整学习与单播循环", "primary", function () {
          pl.loadSteps(buildSteps(), true);
        }));
      },
      renderCanvas: function (st) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:12px;";

        var svg = SVG.el("svg", { viewBox: "0 0 720 185", class: "mem-svg", style: "width:100%;height:185px;" });
        svg.appendChild(SVG.defs());

        // Switch center box
        svg.appendChild(SVG.el("rect", {
          x: 280, y: 55, width: 160, height: 70, rx: 14,
          fill: "rgba(109,92,231,0.12)", stroke: "#6d5ce7", "stroke-width": "2.2"
        }));
        svg.appendChild(SVG.el("text", { x: 360, y: 86, "text-anchor": "middle", "font-size": "13", "font-weight": "800", fill: "#4c1d95" }, "L2 Switch"));
        svg.appendChild(SVG.el("text", { x: 360, y: 105, "text-anchor": "middle", "font-size": "10", "font-family": "var(--font-mono)", fill: "#6d5ce7" }, st.actionLbl || "CAM Forwarding"));

        var ports = [
          { port: "P1", mac: "MAC_A", x: 95,  y: 38,  sx: 280, sy: 72 },
          { port: "P2", mac: "MAC_B", x: 95,  y: 145, sx: 280, sy: 108 },
          { port: "P3", mac: "MAC_C", x: 625, y: 38,  sx: 440, sy: 72 },
          { port: "P4", mac: "MAC_D", x: 625, y: 145, sx: 440, sy: 108 }
        ];

        ports.forEach(function (p) {
          var isIn = st.inPort === p.port;
          var isOut = (st.outPorts || []).indexOf(p.port) !== -1;
          var col = isIn ? "#6d5ce7" : (isOut ? "#84cc16" : "#cbd5e1");
          var cls = (isIn || isOut) ? "svg-flow-edge" : "";
          svg.appendChild(SVG.el("line", {
            x1: isIn ? p.x + (p.x < 360 ? 52 : -52) : p.sx,
            y1: isIn ? p.y : p.sy,
            x2: isIn ? p.sx : p.x + (p.x < 360 ? 52 : -52),
            y2: isIn ? p.sy : p.y,
            stroke: col, "stroke-width": (isIn || isOut) ? "3" : "1.8", class: cls,
            "marker-end": isIn ? "url(#arr-lav)" : (isOut ? "url(#arr-lime)" : "")
          }));
          svg.appendChild(SVG.el("rect", {
            x: p.x - 52, y: p.y - 22, width: 104, height: 44, rx: 10,
            fill: isIn ? "rgba(109,92,231,0.14)" : (isOut ? "rgba(190,242,100,0.25)" : "#fff"),
            stroke: col, "stroke-width": (isIn || isOut) ? "2.4" : "1.4"
          }));
          svg.appendChild(SVG.el("text", { x: p.x, y: p.y - 2, "text-anchor": "middle", "font-size": "11.5", "font-weight": "700", fill: "#0f172a" }, p.port + " · " + p.mac));
          svg.appendChild(SVG.el("text", { x: p.x, y: p.y + 13, "text-anchor": "middle", "font-size": "9.5", "font-family": "var(--font-mono)", fill: "#64748b" },
            isIn ? "RX 发送方" : (isOut ? "TX 收到帧" : "Idle")));
        });
        wrap.appendChild(svg);

        // MAC Table
        var tbl = document.createElement("div");
        tbl.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 14px;border-radius:10px;background:var(--bg-card);border:1px solid var(--border-strong);font-family:var(--font-mono);font-size:11.5px;";
        tbl.innerHTML = '<strong style="color:var(--text-main);">MAC 转发表:</strong>';
        if (!st.table.length) {
          var empty = document.createElement("span");
          empty.style.color = "var(--text-muted)";
          empty.textContent = "(空表 · 尚未学到任何接口)";
          tbl.appendChild(empty);
        } else {
          st.table.forEach(function (row) {
            var chip = document.createElement("span");
            chip.setAttribute("data-flip-id", "mac-" + row.mac);
            chip.setAttribute("data-ghost-label", row.mac + "→" + row.port);
            chip.style.cssText = "padding:4px 9px;border-radius:7px;background:rgba(109,92,231,0.1);border:1px solid rgba(109,92,231,0.35);color:#4c1d95;font-weight:700;";
            chip.textContent = row.mac + " @ " + row.port + " (TTL 300s)";
            tbl.appendChild(chip);
          });
        }
        wrap.appendChild(tbl);
        return wrap;
      }
    });

    function buildSteps() {
      return [
        {
          line: 2, skelLine: 2,
          title: "1. P1 收到 A→C 帧：逆向学习 Src=MAC_A",
          detail: "交换机从端口 P1 收到 MAC_A 发来的帧，立刻记住 MAC_A 在 P1！此时表里还不知道 MAC_C 在哪。",
          vars: { inPort: "P1", learn: "MAC_A → P1", dst: "MAC_C (MISS)" },
          state: { inPort: "P1", outPorts: [], actionLbl: "Learn MAC_A@P1", table: [{ mac: "MAC_A", port: "P1" }] }
        },
        {
          line: 7, skelLine: 3,
          title: "2. MAC_C 未命中 → 向除 P1 外所有端口泛洪",
          detail: "查表找不到目的 MAC_C，交换机向 P2、P3、P4 泛洪复制该帧（绝不回发给入端口 P1）。",
          vars: { lookup_MAC_C: "MISS", flood: "P2, P3, P4" },
          state: { inPort: "P1", outPorts: ["P2", "P3", "P4"], actionLbl: "Flooding P2,P3,P4", table: [{ mac: "MAC_A", port: "P1" }] }
        },
        {
          line: 2, skelLine: 2,
          title: "3. P3 收到 C→A 回包：逆向学习 Src=MAC_C",
          detail: "端口 P3 上的主机 C 回复主机 A，交换机趁机记下 MAC_C → P3 并刷新表项。",
          vars: { inPort: "P3", learn: "MAC_C → P3" },
          state: { inPort: "P3", outPorts: [], actionLbl: "Learn MAC_C@P3", table: [{ mac: "MAC_A", port: "P1" }, { mac: "MAC_C", port: "P3" }] }
        },
        {
          line: 5, skelLine: 3,
          title: "4. 命中 MAC_A @ P1 → 精准点对点单播转发！",
          detail: "查表得知 MAC_A 在 P1，帧直接经内部背板矩阵单播送到 P1，P2 与 P4 完全不被打扰（冲突域彻底隔离）。",
          vars: { lookup_MAC_A: "HIT (P1)", forward: "Unicast P1" },
          telemetry: { alert: false, text: "✓ 双向 MAC 自学习完成：后续 A↔C 通信实现 100% 静音单播！" },
          state: { inPort: "P3", outPorts: ["P1"], actionLbl: "Unicast P3 → P1", table: [{ mac: "MAC_A", port: "P1" }, { mac: "MAC_C", port: "P3" }] }
        }
      ];
    }

    player.loadSteps(buildSteps());
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 3-1: CIDR 子网掩码与最长前缀匹配 (ip-nat/cidr) — 9 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["ip-nat/cidr"] = function (mount, sublab) {
    var ROUTES = [
      { cidr: "0.0.0.0/0",        len: 0,  netBits: "",                         hop: "ISP-Default (eth0)" },
      { cidr: "192.168.0.0/16",   len: 16, netBits: "11000000.10101000",        hop: "Campus-Core (eth1)" },
      { cidr: "192.168.10.0/24",  len: 24, netBits: "11000000.10101000.00001010", hop: "Building-B (eth2)" },
      { cidr: "192.168.10.64/26", len: 26, netBits: "11000000.10101000.00001010.01", hop: "Lab-Rack-4 (eth3)" }
    ];

    function ipToBin(ip) {
      return ip.split(".").map(function (n) {
        return ("00000000" + parseInt(n, 10).toString(2)).slice(-8);
      }).join(".");
    }

    function matchLen(ipBinFlat, r) {
      if (r.len === 0) return true;
      var rFlat = r.netBits.replace(/\./g, "");
      return ipBinFlat.slice(0, r.len) === rFlat;
    }

    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeTag("目的 IP:"));
        var inp = document.createElement("input");
        inp.type = "text";
        inp.value = "192.168.10.75";
        inp.style.width = "136px";
        inp.className = "lab-inp";
        bar.appendChild(inp);

        bar.appendChild(makeBtn("🔍 LPM 逐条匹配", "primary", function () {
          var v = (inp.value || "192.168.10.75").trim();
          if (!/^\d+\.\d+\.\d+\.\d+$/.test(v)) v = "192.168.10.75";
          pl.loadSteps(buildSteps(v), true);
        }));
      },
      renderCanvas: function (st) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:10px;";

        var head = document.createElement("div");
        head.style.cssText = "padding:10px 14px;border-radius:10px;background:#0f172a;color:#e2e8f0;font-family:var(--font-mono);font-size:12px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;";
        head.innerHTML = '<span>Target IP: <strong style="color:#bef264;">' + st.dstIp + '</strong></span><span style="color:#94a3b8;">' + st.dstBin + '</span>';
        wrap.appendChild(head);

        st.rows.forEach(function (r, idx) {
          var isCur = st.curIdx === idx;
          var isBest = st.bestIdx === idx;
          var row = document.createElement("div");
          row.style.cssText =
            "padding:10px 14px;border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-family:var(--font-mono);font-size:12px;border:1.5px solid " +
            (isBest ? "#84cc16" : (isCur ? "#6d5ce7" : "var(--border)")) + ";" +
            "background:" + (isBest ? "rgba(190,242,100,0.22)" : (isCur ? "rgba(109,92,231,0.1)" : "var(--bg-card)")) + ";";
          row.innerHTML =
            '<div><strong>' + r.cidr + '</strong> <span style="color:var(--text-muted);font-size:11px;">→ ' + r.hop + '</span></div>' +
            '<div style="display:flex;align-items:center;gap:8px;">' +
            '<span style="font-size:11px;color:' + (r.matched === true ? "#15803d" : (r.matched === false ? "#be123c" : "#64748b")) + ';">' +
            (r.matched === true ? ("MATCH (/" + r.len + ")") : (r.matched === false ? "MISMATCH" : "PENDING")) +
            '</span>' +
            (isBest ? '<span data-flip-id="lpm-winner" data-ghost-label="BEST /' + r.len + '" style="padding:2px 8px;border-radius:6px;background:#84cc16;color:#0f172a;font-weight:800;font-size:10.5px;">BEST</span>' : '') +
            '</div>';
          wrap.appendChild(row);
        });
        return wrap;
      }
    });

    function buildSteps(ipStr) {
      var dstBin = ipToBin(ipStr);
      var flat = dstBin.replace(/\./g, "");
      var rowsState = ROUTES.map(function (r) { return Object.assign({ matched: null }, r); });
      var steps = [
        {
          line: 2, skelLine: 1,
          title: "1. 初始化最长匹配指针 best_len = -1",
          detail: "把目的 IP " + ipStr + " 转成 32 位二进制，准备逐一与转发表按掩码长度做前缀比对。",
          vars: { dst: ipStr, best_len: -1 },
          state: { dstIp: ipStr, dstBin: dstBin, curIdx: -1, bestIdx: -1, rows: JSON.parse(JSON.stringify(rowsState)) }
        }
      ];

      var bestIdx = -1, bestLen = -1;
      ROUTES.forEach(function (r, idx) {
        var ok = matchLen(flat, r);
        rowsState[idx].matched = ok;
        if (ok && r.len > bestLen) { bestLen = r.len; bestIdx = idx; }
        steps.push({
          line: ok ? 6 : 4, skelLine: ok ? 4 : 3,
          title: (idx + 2) + ". 比对表项 " + r.cidr + (ok ? " → 命中！更新最长前缀 /" + r.len : " → 前缀失配"),
          detail: ok
            ? "前 " + r.len + " 位完全一致且 " + r.len + " 比之前更长，将最优转发出口暂定为 " + r.hop + "。"
            : "前 " + r.len + " 位与该表项网络号不一致，跳过。",
          vars: { checking: r.cidr, matched: ok, best: bestIdx >= 0 ? ROUTES[bestIdx].cidr : "none" },
          state: { dstIp: ipStr, dstBin: dstBin, curIdx: idx, bestIdx: bestIdx, rows: JSON.parse(JSON.stringify(rowsState)) }
        });
      });

      var win = ROUTES[bestIdx >= 0 ? bestIdx : 0];
      steps.push({
        line: 9, skelLine: 4,
        title: (ROUTES.length + 2) + ". 确定最终出口：" + win.cidr + " → " + win.hop,
        detail: "扫描完毕！虽然有多条路由都能涵盖该 IP，但路由器严格遵守 LPM（最长前缀匹配）原则从 " + win.hop + " 转发且 TTL-1。",
        vars: { winner: win.cidr, nextHop: win.hop },
        telemetry: { alert: false, text: "✓ LPM 命中 " + win.cidr + "（/" + win.len + " 最精确）→ " + win.hop },
        state: { dstIp: ipStr, dstBin: dstBin, curIdx: bestIdx, bestIdx: bestIdx, rows: JSON.parse(JSON.stringify(rowsState)) }
      });
      return steps;
    }

    player.loadSteps(buildSteps("192.168.10.75"));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 3-2: NAPT 端口映射转换 (ip-nat/nat) — 7 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["ip-nat/nat"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("🌐 内网主机 A (192.168.1.5)", "primary", function () {
          pl.loadSteps(buildSteps("192.168.1.5", 51000, 60001), true);
        }));
        bar.appendChild(makeBtn("💻 内网主机 B (192.168.1.9)", "", function () {
          pl.loadSteps(buildSteps("192.168.1.9", 52340, 60002), true);
        }));
      },
      renderCanvas: function (st) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:12px;";

        var svg = SVG.el("svg", { viewBox: "0 0 720 175", class: "mem-svg", style: "width:100%;height:175px;" });
        svg.appendChild(SVG.defs());

        var boxes = [
          { x: 105, y: 85, w: 155, title: "私网内网主机", sub: st.privAddr },
          { x: 360, y: 85, w: 175, title: "NAT 边界网关", sub: "公网池 203.0.113.1" },
          { x: 615, y: 85, w: 155, title: "公网目标服务器", sub: "93.184.216.34:443" }
        ];
        boxes.forEach(function (b, idx) {
          var act = st.activeBox === idx;
          svg.appendChild(SVG.el("rect", {
            x: b.x - b.w / 2, y: b.y - 28, width: b.w, height: 56, rx: 12,
            fill: act ? "rgba(109,92,231,0.12)" : "#fff",
            stroke: act ? "#6d5ce7" : "#cbd5e1", "stroke-width": act ? "2.4" : "1.5"
          }));
          svg.appendChild(SVG.el("text", { x: b.x, y: b.y - 5, "text-anchor": "middle", "font-size": "12", "font-weight": "700", fill: "#0f172a" }, b.title));
          svg.appendChild(SVG.el("text", { x: b.x, y: b.y + 13, "text-anchor": "middle", "font-size": "10", "font-family": "var(--font-mono)", fill: "#64748b" }, b.sub));
        });

        if (st.dir === "out") {
          svg.appendChild(SVG.el("line", { x1: 185, y1: 85, x2: 270, y2: 85, stroke: "#6d5ce7", "stroke-width": "3", class: "svg-flow-edge", "marker-end": "url(#arr-lav)" }));
          svg.appendChild(SVG.el("line", { x1: 450, y1: 85, x2: 534, y2: 85, stroke: "#84cc16", "stroke-width": "3", class: "svg-flow-edge", "marker-end": "url(#arr-lime)" }));
        } else if (st.dir === "in") {
          svg.appendChild(SVG.el("line", { x1: 534, y1: 85, x2: 450, y2: 85, stroke: "#84cc16", "stroke-width": "3", class: "svg-flow-edge", "marker-end": "url(#arr-lime)" }));
          svg.appendChild(SVG.el("line", { x1: 270, y1: 85, x2: 185, y2: 85, stroke: "#6d5ce7", "stroke-width": "3", class: "svg-flow-edge", "marker-end": "url(#arr-lav)" }));
        }
        wrap.appendChild(svg);

        var card = document.createElement("div");
        card.style.cssText = "display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:10px 14px;border-radius:10px;background:var(--bg-card);border:1.5px solid var(--border-strong);font-family:var(--font-mono);font-size:12px;";
        card.innerHTML =
          '<div><strong>当前分组头:</strong> <span data-flip-id="nat-hdr" data-ghost-label="' + st.pktHeader + '" style="color:var(--lavender);font-weight:700;">' + st.pktHeader + '</span></div>' +
          '<div><strong>NAT 状态表:</strong> <span style="color:var(--emerald);">' + st.natRow + '</span></div>';
        wrap.appendChild(card);
        return wrap;
      }
    });

    function buildSteps(privIp, privPort, pubPort) {
      var priv = privIp + ":" + privPort;
      var pub = "203.0.113.1:" + pubPort;
      return [
        {
          line: 2, skelLine: 1,
          title: "1. 出站请求抵达网关 · 分配公网端口 " + pubPort,
          detail: "私网地址 " + priv + " 不能直接跑在公网路由器里，NAT 网关为其分配唯一空闲公网映射端口 " + pubPort + "。",
          vars: { privAddr: priv, allocPort: pubPort },
          state: { privAddr: priv, activeBox: 1, dir: "out", pktHeader: "Src=" + priv + " → Dst=93.184.216.34:443", natRow: "(正在建立映射...)" }
        },
        {
          line: 4, skelLine: 1,
          title: "2. 改写 Src IP:Port 并重算校验和出海",
          detail: "把包头源地址改成 " + pub + "，记入 NAT 会话表后重算 IP 与 TCP 伪首部 Checksum 发给外网服务器。",
          vars: { newSrc: pub, checksum: "RECALC" },
          state: { privAddr: priv, activeBox: 2, dir: "out", pktHeader: "Src=" + pub + " → Dst=93.184.216.34:443", natRow: priv + " ⇄ " + pub }
        },
        {
          line: 6, skelLine: 2,
          title: "3. 外网回包到达：按公网目的端口 " + pubPort + " 反查内网主机",
          detail: "服务器回包给 " + pub + "。网关凭映射键 " + pubPort + " 精准反查到内网主人是 " + priv + "。",
          vars: { inboundDst: pub, lookupResult: priv },
          state: { privAddr: priv, activeBox: 1, dir: "in", pktHeader: "Src=93.184.216.34:443 → Dst=" + pub, natRow: priv + " ⇄ " + pub }
        },
        {
          line: 7, skelLine: 2,
          title: "4. 还原目的地址为 " + priv + " 并交付内网",
          detail: "改写 Dst 为私网 " + priv + " 并重算校验和后送入局域网，内网主机毫无感知自己经过了公网地址翻译！",
          vars: { deliveredTo: priv },
          telemetry: { alert: false, text: "✓ NAPT 依靠公网映射端口实现成百上千台内网设备共享一个公网 IP！" },
          state: { privAddr: priv, activeBox: 0, dir: "in", pktHeader: "Src=93.184.216.34:443 → Dst=" + priv, natRow: priv + " ⇄ " + pub }
        }
      ];
    }

    player.loadSteps(buildSteps("192.168.1.5", 51000, 60001));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 4-1: OSPF 链路状态最短路径 (routing/ospf) — 9 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["routing/ospf"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("🌐 正常千兆直连 (R1→R2→R4 cost=2)", "primary", function () {
          pl.loadSteps(buildSteps(false), true);
        }));
        bar.appendChild(makeBtn("🔀 R2-R4 拥塞高代价 (cost=20)", "", function () {
          pl.loadSteps(buildSteps(true), true);
        }));
      },
      renderCanvas: function (st) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:12px;";

        var svg = SVG.el("svg", { viewBox: "0 0 720 205", class: "mem-svg", style: "width:100%;height:205px;" });
        svg.appendChild(SVG.defs());

        var nodes = {
          R1: { x: 110, y: 102 },
          R2: { x: 340, y: 45 },
          R3: { x: 340, y: 160 },
          R4: { x: 585, y: 102 }
        };
        var edges = [
          { u: "R1", v: "R2", w: 1 },
          { u: "R1", v: "R3", w: 3 },
          { u: "R2", v: "R4", w: st.r2r4Cost },
          { u: "R3", v: "R4", w: 2 },
          { u: "R2", v: "R3", w: 1 }
        ];

        edges.forEach(function (e) {
          var a = nodes[e.u], b = nodes[e.v];
          var key = e.u + "-" + e.v;
          var inTree = (st.treeEdges || []).indexOf(key) !== -1;
          svg.appendChild(SVG.el("line", {
            x1: a.x, y1: a.y, x2: b.x, y2: b.y,
            stroke: inTree ? "#84cc16" : "#cbd5e1",
            "stroke-width": inTree ? "4" : "2",
            class: inTree ? "svg-flow-edge" : ""
          }));
          svg.appendChild(SVG.el("rect", {
            x: (a.x + b.x) / 2 - 14, y: (a.y + b.y) / 2 - 11, width: 28, height: 20, rx: 6,
            fill: "#0f172a"
          }));
          svg.appendChild(SVG.el("text", {
            x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 3,
            "text-anchor": "middle", "font-size": "10.5", "font-family": "var(--font-mono)",
            fill: "#bef264", "font-weight": "800"
          }, String(e.w)));
        });

        Object.keys(nodes).forEach(function (id) {
          var n = nodes[id];
          var done = (st.settled || []).indexOf(id) !== -1;
          var cur = st.current === id;
          svg.appendChild(SVG.el("circle", {
            cx: n.x, cy: n.y, r: 26,
            fill: cur ? "rgba(109,92,231,0.18)" : (done ? "rgba(190,242,100,0.28)" : "#fff"),
            stroke: cur ? "#6d5ce7" : (done ? "#84cc16" : "#64748b"),
            "stroke-width": (cur || done) ? "3" : "1.8"
          }));
          svg.appendChild(SVG.el("text", { x: n.x, y: n.y - 2, "text-anchor": "middle", "font-size": "12", "font-weight": "800", fill: "#0f172a" }, id));
          svg.appendChild(SVG.el("text", { x: n.x, y: n.y + 13, "text-anchor": "middle", "font-size": "9.5", "font-family": "var(--font-mono)", fill: "#6d5ce7" },
            "d=" + st.dist[id]));
        });
        wrap.appendChild(svg);
        return wrap;
      }
    });

    function buildSteps(congested) {
      var w24 = congested ? 20 : 1;
      if (congested) {
        return [
          {
            line: 2, skelLine: 1,
            title: "1. LSA 洪泛更新：R2-R4 带宽代价飙升为 20",
            detail: "全区路由器同步相同 LSDB：发现 R2-R4 拥塞/降速，Cost 变成 20。R1 以自己为根准备跑 Dijkstra。",
            vars: { cost_R2_R4: 20, LSDB: "Synced" },
            state: { r2r4Cost: w24, current: "R1", settled: ["R1"], treeEdges: [], dist: { R1: 0, R2: "∞", R3: "∞", R4: "∞" } }
          },
          {
            line: 5, skelLine: 2,
            title: "2. 弹出最小节点 R2 (d=1)，发现经 R2-R3 仅 cost=2",
            detail: "R1 先走 R1→R2 (d=1)，再松弛 R2→R3 得 1+1=2，居然比直连 R1→R3 (cost=3) 还便宜！",
            vars: { pop: "R2 (d=1)", relax_R3: "1+1=2 (<3)" },
            state: { r2r4Cost: w24, current: "R2", settled: ["R1", "R2"], treeEdges: ["R1-R2"], dist: { R1: 0, R2: 1, R3: 2, R4: 21 } }
          },
          {
            line: 7, skelLine: 2,
            title: "3. 弹出 R3 (d=2)，松弛出到 R4 更优路径 d=4！",
            detail: "经由 R1→R2→R3→R4 总代价 1+1+2 = 4，远低于走拥塞的 R2→R4 (21)，立刻刷新 SPF 树。",
            vars: { pop: "R3 (d=2)", best_R4: 4, path: "R1→R2→R3→R4" },
            telemetry: { alert: false, text: "✓ OSPF 依据带宽代价秒级绕开拥塞链路，选出 R1→R2→R3→R4 (cost=4)！" },
            state: { r2r4Cost: w24, current: "R4", settled: ["R1", "R2", "R3", "R4"], treeEdges: ["R1-R2", "R2-R3", "R3-R4"], dist: { R1: 0, R2: 1, R3: 2, R4: 4 } }
          }
        ];
      }
      return [
        {
          line: 2, skelLine: 1,
          title: "1. 洪泛 LSA 同步全网拓扑 LSDB",
          detail: "区域内每台路由器共享同一张带权有向图，R1 从 d[R1]=0 开始构筑 SPF 最短路径树。",
          vars: { LSDB: "Identical", root: "R1" },
          state: { r2r4Cost: 1, current: "R1", settled: ["R1"], treeEdges: [], dist: { R1: 0, R2: "∞", R3: "∞", R4: "∞" } }
        },
        {
          line: 5, skelLine: 2,
          title: "2. 贪心取出 R2 (d=1)，松弛 R4 与 R3",
          detail: "从优先队列取出最小节点 R2，更新 d[R4]=1+1=2，d[R3]=1+1=2。",
          vars: { pop: "R2", d_R4: 2, d_R3: 2 },
          state: { r2r4Cost: 1, current: "R2", settled: ["R1", "R2"], treeEdges: ["R1-R2"], dist: { R1: 0, R2: 1, R3: 2, R4: 2 } }
        },
        {
          line: 7, skelLine: 3,
          title: "3. 收敛完成：生成无环最短路径树 (R1→R2→R4 cost=2)",
          detail: "OSPF 每台设备各自算出的树绝对无环，直接把下一跳写入路由转发表。",
          vars: { best_R4: 2, nextHop: "R2" },
          telemetry: { alert: false, text: "✓ Dijkstra SPF 收敛完成：无环且全网视角一致！" },
          state: { r2r4Cost: 1, current: "R4", settled: ["R1", "R2", "R3", "R4"], treeEdges: ["R1-R2", "R2-R4", "R2-R3"], dist: { R1: 0, R2: 1, R3: 2, R4: 2 } }
        }
      ];
    }

    player.loadSteps(buildSteps(true));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 4-2: 距离向量与路由环路 / TTL 归零 (routing/rip) — 7 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["routing/rip"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("💥 复现 Count-to-Infinity 环路 + TTL 熔断", "danger", function () {
          pl.loadSteps(buildSteps(), true);
        }));
      },
      renderCanvas: function (st, step) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:12px;";

        var svg = SVG.el("svg", { viewBox: "0 0 720 170", class: "mem-svg", style: "width:100%;height:170px;" });
        svg.appendChild(SVG.defs());

        // R1 <-> R2 -x-> Net
        svg.appendChild(SVG.el("line", {
          x1: 185, y1: 80, x2: 355, y2: 80,
          stroke: st.loop ? "#f43f5e" : "#6d5ce7", "stroke-width": st.loop ? "3.4" : "2.4",
          class: st.loop ? "svg-flow-edge" : "", "marker-end": st.loop ? "url(#arr-rose)" : "url(#arr-lav)"
        }));
        if (st.loop) {
          svg.appendChild(SVG.el("line", {
            x1: 355, y1: 96, x2: 185, y2: 96, stroke: "#f43f5e", "stroke-width": "3.4",
            class: "svg-flow-edge", "marker-end": "url(#arr-rose)"
          }));
          svg.appendChild(SVG.el("text", { x: 270, y: 66, "text-anchor": "middle", "font-size": "11", "font-family": "var(--font-mono)", fill: "#e11d48", "font-weight": "800" },
            "💥 Ping-Pong Loop! TTL=" + st.ttl));
        }
        svg.appendChild(SVG.el("line", {
          x1: 445, y1: 88, x2: 565, y2: 88,
          stroke: st.linkDown ? "#f43f5e" : "#84cc16",
          "stroke-width": "2.6", "stroke-dasharray": st.linkDown ? "5 5" : ""
        }));
        if (st.linkDown) {
          svg.appendChild(SVG.el("text", { x: 505, y: 74, "text-anchor": "middle", "font-size": "14", fill: "#e11d48", "font-weight": "900" }, "✕ DOWN"));
        }

        var nodes = [
          { x: 135, title: "R1", sub: "Net via R2: cost=" + st.r1Cost },
          { x: 400, title: "R2", sub: "Net via " + st.r2Via + ": cost=" + st.r2Cost },
          { x: 615, title: "Net 10.0/16", sub: st.linkDown ? "已断网不可达" : "在线" }
        ];
        nodes.forEach(function (n, idx) {
          var isErr = st.loop && idx < 2;
          svg.appendChild(SVG.el("rect", {
            x: n.x - 75, y: 54, width: 150, height: 68, rx: 12,
            fill: isErr ? "rgba(244,63,94,0.12)" : "#fff",
            stroke: isErr ? "#f43f5e" : "#cbd5e1", "stroke-width": isErr ? "2.4" : "1.6"
          }));
          svg.appendChild(SVG.el("text", { x: n.x, y: 80, "text-anchor": "middle", "font-size": "13", "font-weight": "800", fill: "#0f172a" }, n.title));
          svg.appendChild(SVG.el("text", { x: n.x, y: 101, "text-anchor": "middle", "font-size": "10", "font-family": "var(--font-mono)", fill: isErr ? "#be123c" : "#64748b" }, n.sub));
        });
        wrap.appendChild(svg);

        var bar = document.createElement("div");
        bar.style.cssText = "padding:10px 14px;border-radius:10px;background:var(--bg-card);border:1.5px solid " + (step.isBug ? "var(--rose)" : "var(--border-strong)") + ";font-family:var(--font-mono);font-size:12px;display:flex;justify-content:space-between;";
        bar.innerHTML = '<span><strong>RIP 跳数上限 (16=∞):</strong> R1=' + st.r1Cost + ', R2=' + st.r2Cost + '</span><span><strong>IP TTL 保险丝:</strong> ' + st.ttl + '</span>';
        wrap.appendChild(bar);
        return wrap;
      }
    });

    function buildSteps() {
      return [
        {
          line: 1, skelLine: 1,
          title: "1. 初始收敛态：R1 → R2 → Net (总跳数 2)",
          detail: "网络正常时 R2 直连 Net (cost=1)，并告诉邻居 R1 自己到 Net 只需 1 跳，于是 R1 记录 cost=2。",
          vars: { R2_Net: 1, R1_Net: 2 },
          state: { linkDown: false, loop: false, r1Cost: 2, r2Cost: 1, r2Via: "Direct", ttl: 64 }
        },
        {
          line: 2, skelLine: 1,
          title: "2. 突发断网：R2 直连 Net 断开，标记 cost=16 (∞)",
          detail: "网线被拔断，R2 刚把 Net 改为 16 不可达，还来不及广播给 R1……",
          vars: { R2_link: "DOWN", R2_Net: 16 },
          state: { linkDown: true, loop: false, r1Cost: 2, r2Cost: 16, r2Via: "None", ttl: 64 }
        },
        {
          line: 5, skelLine: 2, isBug: true,
          title: "3. 💥 误信旧表：R1 报旧数 cost=2，R2 竟指向 R1 (cost=3)！",
          detail: "只看邻居数字的 Bellman-Ford 协议酿成惨剧：R2 以为 R1 还有路可走，把自己的下一跳指向了 R1，路由环路瞬间形成！",
          vars: { R2_via: "R1 💥", R2_Net: 3 },
          state: { linkDown: true, loop: true, r1Cost: 2, r2Cost: 3, r2Via: "R1 💥", ttl: 62 }
        },
        {
          line: 6, skelLine: 2, isBug: true,
          title: "4. Count-to-Infinity：互相踢皮球爬升到 cost=7→8...",
          detail: "R1 发现 R2 涨到 3 就跟着涨到 4，R2 再涨到 5……数据包在 R1↔R2 之间疯狂乒乓空转，TTL 飞速下降！",
          vars: { R1_Net: 8, R2_Net: 7, pktTTL: 2 },
          state: { linkDown: true, loop: true, r1Cost: 8, r2Cost: 7, r2Via: "R1 💥", ttl: 2 }
        },
        {
          line: 7, skelLine: 3, isBug: true,
          title: "5. 💥 TTL 归零熔断！丢包并回送 ICMP Time Exceeded",
          detail: "当数据包 TTL 跌至 0 时，路由器强制丢弃循环包裹并回复 ICMP Type 11 超时报文；而 RIP 也靠 16=∞ 最终停止无穷计数。",
          vars: { ttl: 0, icmp: "Time Exceeded" },
          telemetry: { alert: true, text: "💥 路由环路被 IP TTL=0 保险丝安全熔断！没有 TTL 互联网就会因一次小环路彻底堵死！" },
          state: { linkDown: true, loop: true, r1Cost: 16, r2Cost: 16, r2Via: "DROP", ttl: 0 }
        }
      ];
    }

    player.loadSteps(buildSteps());
    return player;
  };
})(window.DSL);
