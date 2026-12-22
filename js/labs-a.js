/* ═══════════════════════════════════════════════════════════════
   Cisco Packet Tracer 组网实战实验室 — Labs Module A (Ch 01 - 04)
   Shared PT Topology Renderer (DSL.PT) + Switch / VLAN / STP
   ═══════════════════════════════════════════════════════════════ */
(function (DSL) {
  "use strict";
  var esc = DSL.esc;

  // Shared Cisco Packet Tracer Canvas Builder (reused by labs-b.js)
  var PT = DSL.PT = {
    btn: function (label, cls, onClick) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = cls === "bug" ? "case-pill bug-btn" : (cls === "run" ? "run-custom-btn" : "case-pill");
      b.textContent = label;
      b.addEventListener("click", function () { if (onClick) onClick(b); });
      return b;
    },
    ledColor: function (st) {
      if (st === "up") return "#22C55E";
      if (st === "blk" || st === "amber") return "#F59E0B";
      return "#EF4444";
    },
    deviceSvg: function (d) {
      var x = d.x, y = d.y, stroke = d.hl ? "#6D5CE7" : (d.err ? "#E11D48" : "#334155");
      var g = '<g transform="translate(' + x + ',' + y + ')">';
      if (d.hl) g += '<circle r="32" fill="rgba(109,92,231,0.14)" stroke="#6D5CE7" stroke-width="1.6" stroke-dasharray="4 3"/>';
      if (d.kind === "router") {
        g += '<ellipse cx="0" cy="4" rx="26" ry="18" fill="#1D4ED8" stroke="' + stroke + '" stroke-width="2"/>' +
             '<ellipse cx="0" cy="-2" rx="26" ry="16" fill="#2563EB" stroke="' + stroke + '" stroke-width="1.8"/>' +
             '<path d="M-12,-6 L-4,-2 M-12,2 L-4,-2 M12,-6 L4,-2 M12,2 L4,-2 M-5,-10 L0,-14 L5,-10 M-5,6 L0,10 L5,6" stroke="#FFFFFF" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
      } else if (d.kind === "switch" || d.kind === "l3sw") {
        var fill = d.kind === "l3sw" ? "#4F46E5" : "#0284C7";
        g += '<rect x="-28" y="-14" width="56" height="28" rx="6" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"/>' +
             '<path d="M-18,-5 L-4,-5 M-8,-9 L-4,-5 L-8,-1 M18,5 L4,5 M8,1 L4,5 L8,9" stroke="#FFFFFF" stroke-width="2" fill="none" stroke-linecap="round"/>' +
             (d.kind === "l3sw" ? '<text x="0" y="-18" text-anchor="middle" font-size="9" font-weight="800" fill="#4F46E5">L3</text>' : "");
      } else if (d.kind === "server") {
        g += '<rect x="-18" y="-22" width="36" height="44" rx="5" fill="#1E293B" stroke="' + stroke + '" stroke-width="2"/>' +
             '<rect x="-12" y="-15" width="24" height="5" rx="1.5" fill="#38BDF8"/>' +
             '<rect x="-12" y="-6" width="24" height="5" rx="1.5" fill="#64748B"/>' +
             '<circle cx="9" cy="11" r="2.8" fill="#22C55E"/>';
      } else {
        // PC icon
        g += '<rect x="-20" y="-18" width="40" height="26" rx="4" fill="#0F172A" stroke="' + stroke + '" stroke-width="2"/>' +
             '<rect x="-15" y="-13" width="30" height="16" rx="2" fill="' + (d.ok ? "#22C55E" : "#38BDF8") + '" opacity="0.28"/>' +
             '<path d="M-6,8 L-10,16 L10,16 L6,8 Z" fill="#64748B"/>' +
             '<rect x="-18" y="15" width="36" height="4" rx="1.5" fill="#334155"/>';
      }
      g += '<text x="0" y="34" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--text-main)">' + esc(d.name) + '</text>';
      if (d.sub) {
        g += '<text x="0" y="47" text-anchor="middle" font-size="9.5" font-family="var(--font-mono)" fill="var(--text-sec)">' + esc(d.sub) + '</text>';
      }
      if (d.vlan) {
        var vcol = d.vlan === "VLAN 10" ? "#6D5CE7" : (d.vlan === "VLAN 20" ? "#059669" : "#D97706");
        g += '<rect x="-26" y="-34" width="52" height="14" rx="7" fill="' + vcol + '"/>' +
             '<text x="0" y="-24" text-anchor="middle" font-size="8.5" font-weight="800" fill="#FFFFFF" font-family="var(--font-mono)">' + esc(d.vlan) + '</text>';
      }
      return g + '</g>';
    },
    render: function (opts) {
      // opts: { mode, file, devices:[], links:[], pdus:[], cliTitle, cliLines:[] }
      var map = {};
      opts.devices.forEach(function (d) { map[d.id] = d; });
      var w = opts.width || 680, h = opts.height || 205;

      var linesSvg = (opts.links || []).map(function (lk) {
        var a = map[lk.from], b = map[lk.to];
        if (!a || !b) return "";
        var dx = b.x - a.x, dy = b.y - a.y;
        var len = Math.hypot(dx, dy) || 1;
        var nx = dx / len, ny = dy / len;
        var off = lk.offset || 0;
        var ox = -ny * off, oy = nx * off;
        var x1 = a.x + ox, y1 = a.y + oy, x2 = b.x + ox, y2 = b.y + oy;
        var col = lk.err ? "#E11D48" : (lk.trunk ? "#6D5CE7" : (lk.active ? "#84CC16" : "#475569"));
        var dash = lk.trunk ? ' stroke-dasharray="6 4"' : (lk.active ? ' class="svg-flow-edge"' : "");
        var s = '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col + '" stroke-width="' + (lk.active || lk.trunk ? "3" : "2.2") + '"' + dash + '/>';

        // LED triangles/dots near both ends
        var l1x = x1 + nx * 36, l1y = y1 + ny * 36;
        var l2x = x2 - nx * 36, l2y = y2 - ny * 36;
        s += '<circle cx="' + l1x + '" cy="' + l1y + '" r="4.5" fill="' + PT.ledColor(lk.s1 || lk.state || "up") + '" stroke="#FFFFFF" stroke-width="1.2"/>';
        s += '<circle cx="' + l2x + '" cy="' + l2y + '" r="4.5" fill="' + PT.ledColor(lk.s2 || lk.state || "up") + '" stroke="#FFFFFF" stroke-width="1.2"/>';

        if (lk.p1) s += '<text x="' + (l1x + ox * 0.4) + '" y="' + (l1y - 8) + '" text-anchor="middle" font-size="9" font-family="var(--font-mono)" font-weight="700" fill="var(--text-sec)">' + esc(lk.p1) + '</text>';
        if (lk.p2) s += '<text x="' + (l2x + ox * 0.4) + '" y="' + (l2y - 8) + '" text-anchor="middle" font-size="9" font-family="var(--font-mono)" font-weight="700" fill="var(--text-sec)">' + esc(lk.p2) + '</text>';
        if (lk.mid) s += '<rect x="' + ((x1 + x2) / 2 - 36) + '" y="' + ((y1 + y2) / 2 - 10) + '" width="72" height="17" rx="5" fill="var(--bg-card)" stroke="' + col + '" stroke-width="1.2"/>' +
          '<text x="' + ((x1 + x2) / 2) + '" y="' + ((y1 + y2) / 2 + 2) + '" text-anchor="middle" font-size="9" font-family="var(--font-mono)" font-weight="800" fill="' + col + '">' + esc(lk.mid) + '</text>';
        return s;
      }).join("");

      var pduSvg = (opts.pdus || []).map(function (p) {
        var col = p.kind === "err" ? "#E11D48" : (p.kind === "arp" ? "#D97706" : (p.kind === "ok" ? "#16A34A" : "#6D5CE7"));
        return '<g transform="translate(' + p.x + ',' + p.y + ')">' +
          '<rect x="-20" y="-11" width="40" height="22" rx="4" fill="' + col + '" stroke="#FFFFFF" stroke-width="1.5"/>' +
          '<path d="M-18,-9 L0,2 L18,-9" stroke="#FFFFFF" stroke-width="1.4" fill="none"/>' +
          '<text x="0" y="22" text-anchor="middle" font-size="9" font-family="var(--font-mono)" font-weight="800" fill="' + col + '">' + esc(p.label) + '</text>' +
        '</g>';
      }).join("");

      var cliHtml = opts.cliLines ? '<div class="pt-cli-box">' + opts.cliLines.map(function (l) {
        if (l.kind === "cmd") return '<span class="ios-prompt">' + esc(l.p || "R1# ") + '</span><span class="ios-cmd">' + esc(l.t) + '</span>';
        if (l.kind === "ok") return '<span class="ios-ok">' + esc(l.t) + '</span>';
        if (l.kind === "warn") return '<span class="ios-warn">' + esc(l.t) + '</span>';
        if (l.kind === "err") return '<span class="ios-err">' + esc(l.t) + '</span>';
        return '<span class="ios-dim">' + esc(l.t) + '</span>';
      }).join("\n") + '</div>' : "";

      return '<div class="pt-stage">' +
        '<div class="pt-topbar">' +
          '<span><strong>Cisco Packet Tracer</strong> · ' + esc(opts.file || "lab.pkt") + '</span>' +
          '<div class="pt-mode-pills">' +
            '<span class="pt-mode-pill ' + (opts.mode === "sim" ? "" : "on") + '">Realtime</span>' +
            '<span class="pt-mode-pill ' + (opts.mode === "sim" ? "sim" : "") + '">Simulation</span>' +
          '</div>' +
        '</div>' +
        '<div class="pt-topo-wrap">' +
          '<svg viewBox="0 0 ' + w + ' ' + h + '" class="pt-svg">' +
            linesSvg +
            opts.devices.map(PT.deviceSvg).join("") +
            pduSvg +
          '</svg>' +
        '</div>' +
        cliHtml +
      '</div>';
    }
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 1-1: IOS 四大模式与 no shutdown (pt-basics/cli-modes)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["pt-basics/cli-modes"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("▶ 完整开启 R1 Gi0/0", "run", function () { pl.setSteps(buildSteps(false), true); }));
        bar.appendChild(PT.btn("💥 忘记 no shutdown (红灯)", "bug", function () { pl.setSteps(buildSteps(true), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps(forgot) {
      var steps = [
        {
          line: 1, skelLine: 1,
          title: "1. 用户模式 Router> → enable 进入特权模式 #",
          detail: "此时只能做基础查看；输入 enable 后提示符变成 Router#，可以执行 show 与保存命令。",
          vars: { mode: "User → Privileged", link: "down" },
          state: {
            file: "01_basic_ios.pkt",
            devices: [
              { id: "r1", kind: "router", x: 170, y: 100, name: "Router", sub: "Gi0/0: unassigned", hl: true },
              { id: "sw", kind: "switch", x: 390, y: 100, name: "Switch0", sub: "2960-24TT" },
              { id: "pc", kind: "pc", x: 575, y: 100, name: "PC0", sub: "192.168.1.10/24" }
            ],
            links: [
              { from: "r1", to: "sw", p1: "Gi0/0", p2: "Fa0/1", s1: "down", s2: "down" },
              { from: "sw", to: "pc", p1: "Fa0/2", p2: "Fa0", s1: "up", s2: "up" }
            ],
            cliLines: [
              { kind: "cmd", p: "Router> ", t: "enable" },
              { kind: "dim", t: "Router#   (已进入特权执行模式)" }
            ]
          }
        },
        {
          line: 3, skelLine: 2,
          title: "2. configure terminal → hostname R1 改名",
          detail: "进入全局配置模式 (config)# 后，设备名立刻从默认 Router 改成清晰的 R1。",
          vars: { mode: "Global Config", hostname: "R1" },
          state: {
            file: "01_basic_ios.pkt",
            devices: [
              { id: "r1", kind: "router", x: 170, y: 100, name: "R1", sub: "Gi0/0: unassigned", hl: true },
              { id: "sw", kind: "switch", x: 390, y: 100, name: "Switch0", sub: "2960-24TT" },
              { id: "pc", kind: "pc", x: 575, y: 100, name: "PC0", sub: "192.168.1.10/24" }
            ],
            links: [
              { from: "r1", to: "sw", p1: "Gi0/0", p2: "Fa0/1", s1: "down", s2: "down" },
              { from: "sw", to: "pc", p1: "Fa0/2", p2: "Fa0", s1: "up", s2: "up" }
            ],
            cliLines: [
              { kind: "cmd", p: "Router# ", t: "configure terminal" },
              { kind: "cmd", p: "Router(config)# ", t: "hostname R1" },
              { kind: "ok", t: "提示符立即更新为 R1(config)#" }
            ]
          }
        },
        {
          line: 5, skelLine: 3, isBug: forgot,
          title: forgot ? "💥 配完 IP 但忘了 no shutdown → 连线还是红灯！" : "3. 进入 Gi0/0 配置网关 IP 192.168.1.1/24",
          detail: forgot
            ? "虽然配好了 IP 地址，但思科路由器接口默认处于 administratively down 状态，必须敲 no shutdown！"
            : "现在准备执行最后一步 no shutdown 点亮绿灯。",
          vars: { ip: "192.168.1.1/24", status: forgot ? "admin down (红灯!)" : "admin down" },
          state: {
            file: "01_basic_ios.pkt",
            devices: [
              { id: "r1", kind: "router", x: 170, y: 100, name: "R1", sub: "192.168.1.1/24", err: forgot, hl: !forgot },
              { id: "sw", kind: "switch", x: 390, y: 100, name: "Switch0", sub: "2960-24TT" },
              { id: "pc", kind: "pc", x: 575, y: 100, name: "PC0", sub: "192.168.1.10/24" }
            ],
            links: [
              { from: "r1", to: "sw", p1: "Gi0/0", p2: "Fa0/1", s1: "down", s2: "down", err: forgot },
              { from: "sw", to: "pc", p1: "Fa0/2", p2: "Fa0", s1: "up", s2: "up" }
            ],
            cliLines: forgot
              ? [
                  { kind: "cmd", p: "R1# ", t: "show ip interface brief" },
                  { kind: "err", t: "GigabitEthernet0/0   192.168.1.1   administratively down   down" }
                ]
              : [
                  { kind: "cmd", p: "R1(config)# ", t: "interface gigabitEthernet 0/0" },
                  { kind: "cmd", p: "R1(config-if)# ", t: "ip address 192.168.1.1 255.255.255.0" }
                ]
          }
        }
      ];

      if (!forgot) {
        steps.push({
          line: 8, skelLine: 3,
          title: "4. no shutdown → 绿灯亮起！Gi0/0 变为 up/up",
          detail: "show ip interface brief 显示 Status=up 且 Protocol=up，PC0 已经能连通网关 192.168.1.1！",
          vars: { status: "up/up 绿灯", gateway: "192.168.1.1" },
          telemetry: { alert: false, text: "✓ GigabitEthernet0/0 已亮绿灯 (up/up)！" },
          state: {
            file: "01_basic_ios.pkt",
            devices: [
              { id: "r1", kind: "router", x: 170, y: 100, name: "R1", sub: "192.168.1.1/24", hl: true },
              { id: "sw", kind: "switch", x: 390, y: 100, name: "Switch0", sub: "2960-24TT" },
              { id: "pc", kind: "pc", x: 575, y: 100, name: "PC0", sub: "GW: 192.168.1.1", ok: true }
            ],
            links: [
              { from: "r1", to: "sw", p1: "Gi0/0", p2: "Fa0/1", s1: "up", s2: "up", active: true },
              { from: "sw", to: "pc", p1: "Fa0/2", p2: "Fa0", s1: "up", s2: "up" }
            ],
            cliLines: [
              { kind: "cmd", p: "R1(config-if)# ", t: "no shutdown" },
              { kind: "ok", t: "%LINK-5-CHANGED: Interface GigabitEthernet0/0, changed state to up" },
              { kind: "cmd", p: "R1# ", t: "show ip interface brief" },
              { kind: "ok", t: "GigabitEthernet0/0   192.168.1.1   YES manual   up   up" }
            ]
          }
        });
      }
      return steps;
    }

    player.setSteps(buildSteps(false));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 1-2: PC 配 IP 与 Ping PDU 抓包 (pt-basics/pc-ping)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["pt-basics/pc-ping"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("▶ Simulation 信封 Ping", "run", function () { pl.setSteps(buildSteps(), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps() {
      var devs = [
        { id: "pc0", kind: "pc", x: 130, y: 100, name: "PC0", sub: "192.168.1.10/24", ok: true },
        { id: "sw", kind: "switch", x: 340, y: 100, name: "Switch0", sub: "2960-24TT" },
        { id: "pc1", kind: "pc", x: 550, y: 100, name: "PC1", sub: "192.168.1.20/24", ok: true }
      ];
      return [
        {
          line: 1, skelLine: 1,
          title: "1. 在 Desktop → Command Prompt 用 ipconfig 检查配置",
          detail: "确认 PC0 (192.168.1.10) 与 PC1 (192.168.1.20) 位于同一子网 255.255.255.0。",
          vars: { pc0: "192.168.1.10", pc1: "192.168.1.20" },
          state: {
            mode: "sim", file: "02_ping_pdu.pkt", devices: devs,
            links: [{ from: "pc0", to: "sw", p1: "Fa0", p2: "Fa0/1", state: "up" }, { from: "sw", to: "pc1", p1: "Fa0/2", p2: "Fa0", state: "up" }],
            cliLines: [
              { kind: "cmd", p: "PC0> ", t: "ipconfig" },
              { kind: "dim", t: "IPv4 Address: 192.168.1.10   Subnet Mask: 255.255.255.0" }
            ]
          }
        },
        {
          line: 2, skelLine: 3,
          title: "2. 发出 ICMP Echo Request 绿色信封 → 抵达 Switch0",
          detail: "在 Packet Tracer Simulation 模式下，可以看到信封从 PC0 Fa0 穿过直通线进入 Switch0 Fa0/1。",
          vars: { pdu: "ICMP Echo Request" },
          state: {
            mode: "sim", file: "02_ping_pdu.pkt", devices: devs,
            links: [{ from: "pc0", to: "sw", p1: "Fa0", p2: "Fa0/1", state: "up", active: true }, { from: "sw", to: "pc1", p1: "Fa0/2", p2: "Fa0", state: "up" }],
            pdus: [{ x: 235, y: 78, label: "ICMP Req", kind: "icmp" }],
            cliLines: [
              { kind: "cmd", p: "PC0> ", t: "ping 192.168.1.20" },
              { kind: "dim", t: "Pinging 192.168.1.20 with 32 bytes of data:" }
            ]
          }
        },
        {
          line: 3, skelLine: 3,
          title: "3. Switch0 按 MAC 表转发 → 抵达 PC1",
          detail: "交换机查 MAC 转发表后直接单播送到 Fa0/2 端口的 PC1。",
          vars: { fwd: "Fa0/1 → Fa0/2" },
          state: {
            mode: "sim", file: "02_ping_pdu.pkt", devices: devs,
            links: [{ from: "pc0", to: "sw", p1: "Fa0", p2: "Fa0/1", state: "up" }, { from: "sw", to: "pc1", p1: "Fa0/2", p2: "Fa0", state: "up", active: true }],
            pdus: [{ x: 445, y: 78, label: "ICMP Req", kind: "icmp" }],
            cliLines: [{ kind: "dim", t: "Switch0 查 CAM 表: MAC_PC1 @ Fa0/2 -> 精准转发" }]
          }
        },
        {
          line: 5, skelLine: 3,
          title: "4. PC1 回送 Echo Reply → 0% packet loss！",
          detail: "PC0 收到 4/4 回复，绿勾 Successful！",
          vars: { loss: "0%", rtt: "<1ms" },
          telemetry: { alert: false, text: "✓ Ping Successful: Sent=4, Received=4, Lost=0！" },
          state: {
            mode: "sim", file: "02_ping_pdu.pkt", devices: devs,
            links: [{ from: "pc0", to: "sw", p1: "Fa0", p2: "Fa0/1", state: "up", active: true }, { from: "sw", to: "pc1", p1: "Fa0/2", p2: "Fa0", state: "up", active: true }],
            pdus: [{ x: 235, y: 78, label: "ICMP Reply ✓", kind: "ok" }],
            cliLines: [
              { kind: "ok", t: "Reply from 192.168.1.20: bytes=32 time<1ms TTL=128" },
              { kind: "ok", t: "Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)" }
            ]
          }
        }
      ];
    }

    player.setSteps(buildSteps());
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 2-1: VLAN 10/20 隔离 (switch-vlan/vlan-access)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["switch-vlan/vlan-access"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("✓ 同 VLAN 10 互通", "run", function () { pl.setSteps(buildSteps("same"), true); }));
        bar.appendChild(PT.btn("💥 跨 VLAN 10 → 20 被隔离", "bug", function () { pl.setSteps(buildSteps("cross"), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps(mode) {
      var devs = [
        { id: "sw", kind: "switch", x: 340, y: 100, name: "Switch0", sub: "VLAN 10 / 20" },
        { id: "pc0", kind: "pc", x: 120, y: 55, name: "PC0", sub: "192.168.1.10", vlan: "VLAN 10" },
        { id: "pc1", kind: "pc", x: 120, y: 155, name: "PC1", sub: "192.168.1.11", vlan: "VLAN 10" },
        { id: "pc2", kind: "pc", x: 560, y: 105, name: "PC2", sub: "192.168.1.20", vlan: "VLAN 20" }
      ];
      if (mode === "cross") {
        return [{
          line: 8, isBug: true, skelLine: 2,
          title: "💥 PC0(VLAN 10) ping PC2(VLAN 20) → 二层严格拦截！",
          detail: "即使 IP 都在 192.168.1.x 网段，Switch0 也绝不会把 VLAN 10 的帧转发到 VLAN 20 端口！",
          vars: { srcVlan: 10, dstVlan: 20, result: "DROP" },
          telemetry: { alert: true, text: "💥 跨 VLAN 被二层隔离：需配置单臂路由或三层交换机才能互通！" },
          state: {
            mode: "sim", file: "03_vlan_access.pkt", devices: devs,
            links: [
              { from: "pc0", to: "sw", p1: "Fa0/1", state: "up", active: true },
              { from: "pc1", to: "sw", p1: "Fa0/2", state: "up" },
              { from: "sw", to: "pc2", p1: "Fa0/3", state: "up", err: true }
            ],
            pdus: [{ x: 340, y: 56, label: "VLAN隔离 ✕", kind: "err" }],
            cliLines: [
              { kind: "cmd", p: "Switch# ", t: "show vlan brief" },
              { kind: "dim", t: "10   Dev     active    Fa0/1, Fa0/2" },
              { kind: "warn", t: "20   HR      active    Fa0/3   (PC0 → PC2 无法二层互通!)" }
            ]
          }
        }];
      }
      return [
        {
          line: 2, skelLine: 1,
          title: "1. 创建 VLAN 10 (Dev) 与 VLAN 20 (HR)",
          detail: "先在全局配置模式下声明两个部门 VLAN，把默认 VLAN 1 拆开。",
          vars: { vlan10: "Dev", vlan20: "HR" },
          state: {
            file: "03_vlan_access.pkt", devices: devs,
            links: [{ from: "pc0", to: "sw", p1: "Fa0/1", state: "up" }, { from: "pc1", to: "sw", p1: "Fa0/2", state: "up" }, { from: "sw", to: "pc2", p1: "Fa0/3", state: "up" }],
            cliLines: [
              { kind: "cmd", p: "Switch(config)# ", t: "vlan 10" },
              { kind: "cmd", p: "Switch(config-vlan)# ", t: "name Dev" },
              { kind: "cmd", p: "Switch(config)# ", t: "vlan 20" },
              { kind: "cmd", p: "Switch(config-vlan)# ", t: "name HR" }
            ]
          }
        },
        {
          line: 7, skelLine: 2,
          title: "2. Fa0/1-2 划入 VLAN 10 → PC0 与 PC1 互通正常！",
          detail: "Access 端口绑定后，PC0 ↔ PC1 同处 VLAN 10 广播域，ping 丝滑成功。",
          vars: { accessPorts: "Fa0/1-2 → VLAN 10" },
          telemetry: { alert: false, text: "✓ 同 VLAN 10 内 PC0 ↔ PC1 正常互通！" },
          state: {
            mode: "sim", file: "03_vlan_access.pkt", devices: devs,
            links: [
              { from: "pc0", to: "sw", p1: "Fa0/1", state: "up", active: true },
              { from: "pc1", to: "sw", p1: "Fa0/2", state: "up", active: true },
              { from: "sw", to: "pc2", p1: "Fa0/3", state: "up" }
            ],
            pdus: [{ x: 225, y: 112, label: "VLAN10 ✓", kind: "ok" }],
            cliLines: [
              { kind: "cmd", p: "Switch# ", t: "show vlan brief" },
              { kind: "ok", t: "10   Dev     active    Fa0/1, Fa0/2" },
              { kind: "dim", t: "20   HR      active    Fa0/3" }
            ]
          }
        }
      ];
    }

    player.setSteps(buildSteps("same"));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 2-2: Trunk 干道与 802.1Q Tag (switch-vlan/trunk-8021q)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["switch-vlan/trunk-8021q"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("▶ 演示 Trunk 802.1Q 透传", "run", function () { pl.setSteps(buildSteps(), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps() {
      var devs = [
        { id: "pc0", kind: "pc", x: 85, y: 100, name: "PC0", vlan: "VLAN 10" },
        { id: "sw1", kind: "switch", x: 235, y: 100, name: "SW1", sub: "2960" },
        { id: "sw2", kind: "switch", x: 445, y: 100, name: "SW2", sub: "2960" },
        { id: "pc1", kind: "pc", x: 595, y: 100, name: "PC1", vlan: "VLAN 10" }
      ];
      return [
        {
          line: 2, skelLine: 1,
          title: "1. 在 SW1 与 SW2 的互联口 Gi0/1 配置 switchport mode trunk",
          detail: "把级联口设成 Trunk 干道，一根物理网线就能同时传输 VLAN 10 和 VLAN 20！",
          vars: { mode: "Trunk", allowed: "10,20" },
          state: {
            file: "04_trunk_8021q.pkt", devices: devs,
            links: [
              { from: "pc0", to: "sw1", state: "up" },
              { from: "sw1", to: "sw2", p1: "Gi0/1", p2: "Gi0/1", state: "up", trunk: true, mid: "TRUNK 10,20" },
              { from: "sw2", to: "pc1", state: "up" }
            ],
            cliLines: [
              { kind: "cmd", p: "SW1(config-if)# ", t: "switchport mode trunk" },
              { kind: "cmd", p: "SW1(config-if)# ", t: "switchport trunk allowed vlan 10,20" }
            ]
          }
        },
        {
          line: 6, skelLine: 2,
          title: "2. 帧经过 Trunk 时打上 802.1Q Tag=10 → 跨交换机精准还原！",
          detail: "PC0 发的普通帧进入 SW1 后，离开 Gi0/1 时插入 4B 802.1Q 标签(VID=10)；到达 SW2 后剥掉标签只送往 VLAN 10 的 PC1！",
          vars: { tag: "802.1Q VID=10" },
          telemetry: { alert: false, text: "✓ show interfaces trunk 确认 Status=trunking！" },
          state: {
            mode: "sim", file: "04_trunk_8021q.pkt", devices: devs,
            links: [
              { from: "pc0", to: "sw1", state: "up" },
              { from: "sw1", to: "sw2", p1: "Gi0/1", p2: "Gi0/1", state: "up", trunk: true, active: true, mid: "802.1Q" },
              { from: "sw2", to: "pc1", state: "up", active: true }
            ],
            pdus: [{ x: 340, y: 66, label: "Tag:VID=10", kind: "icmp" }],
            cliLines: [
              { kind: "cmd", p: "SW1# ", t: "show interfaces trunk" },
              { kind: "ok", t: "Port     Mode   Encapsulation  Status    Native vlan" },
              { kind: "ok", t: "Gig0/1   on     802.1q         trunking  1" }
            ]
          }
        }
      ];
    }

    player.setSteps(buildSteps());
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 3-1: 单臂路由 Router-on-a-Stick (inter-vlan/roas)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["inter-vlan/roas"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("▶ 演示 VLAN 10 → R1 → VLAN 20", "run", function () { pl.setSteps(buildSteps(), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps() {
      var devs = [
        { id: "r1", kind: "router", x: 340, y: 48, name: "R1", sub: ".10 / .20 网关", hl: true },
        { id: "sw", kind: "switch", x: 340, y: 138, name: "Switch0", sub: "Fa0/24 Trunk" },
        { id: "pc0", kind: "pc", x: 115, y: 138, name: "PC0", sub: "192.168.10.2", vlan: "VLAN 10" },
        { id: "pc1", kind: "pc", x: 565, y: 138, name: "PC1", sub: "192.168.20.2", vlan: "VLAN 20" }
      ];
      return [
        {
          line: 5, skelLine: 2,
          title: "1. 子接口 Gi0/0.10 绑定 dot1Q 10 并配网关 192.168.10.1",
          detail: "先执行 encapsulation dot1Q 10 再配 IP，R1 的物理单线就能作为 VLAN 10 的默认网关。",
          vars: { subif: "Gi0/0.10", gw: "192.168.10.1" },
          state: {
            file: "05_roas.pkt", devices: devs,
            links: [
              { from: "r1", to: "sw", p1: "Gi0/0", p2: "Fa0/24", state: "up", trunk: true, mid: "TRUNK" },
              { from: "pc0", to: "sw", state: "up" },
              { from: "sw", to: "pc1", state: "up" }
            ],
            cliLines: [
              { kind: "cmd", p: "R1(config-subif)# ", t: "encapsulation dot1Q 10" },
              { kind: "cmd", p: "R1(config-subif)# ", t: "ip address 192.168.10.1 255.255.255.0" }
            ]
          }
        },
        {
          line: 8, skelLine: 2,
          title: "2. PC0(VLAN 10) 上行至 R1 路由改签 → 下行抵达 PC1(VLAN 20)！",
          detail: "包带着 Tag 10 上到 R1，经三层路由转交 Gi0/0.20 换成 Tag 20 送回交换机，最终到达 PC1。",
          vars: { crossVlan: "10 → R1 → 20" },
          telemetry: { alert: false, text: "✓ 单臂路由成功打通 VLAN 10 ↔ VLAN 20！" },
          state: {
            mode: "sim", file: "05_roas.pkt", devices: devs,
            links: [
              { from: "r1", to: "sw", p1: "Gi0/0", p2: "Fa0/24", state: "up", trunk: true, active: true, mid: "10→20" },
              { from: "pc0", to: "sw", state: "up", active: true },
              { from: "sw", to: "pc1", state: "up", active: true }
            ],
            pdus: [{ x: 452, y: 112, label: "Tag:20 ✓", kind: "ok" }],
            cliLines: [
              { kind: "ok", t: "C  192.168.10.0/24 is directly connected, GigabitEthernet0/0.10" },
              { kind: "ok", t: "C  192.168.20.0/24 is directly connected, GigabitEthernet0/0.20" }
            ]
          }
        }
      ];
    }

    player.setSteps(buildSteps());
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 3-2: 三层交换机 3560 SVI (inter-vlan/l3-svi)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["inter-vlan/l3-svi"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("✓ 开启 ip routing 线速互通", "run", function () { pl.setSteps(buildSteps(), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps() {
      var devs = [
        { id: "sw", kind: "l3sw", x: 340, y: 100, name: "SW3560", sub: "SVI: .10.1 / .20.1", hl: true },
        { id: "pc0", kind: "pc", x: 115, y: 100, name: "PC0", sub: "192.168.10.2", vlan: "VLAN 10", ok: true },
        { id: "pc1", kind: "pc", x: 565, y: 100, name: "PC1", sub: "192.168.20.2", vlan: "VLAN 20", ok: true }
      ];
      return [
        {
          line: 1, skelLine: 1,
          title: "1. 必须先在 3560 上开启全局 ip routing",
          detail: "3560 默认仅做二层交换，敲下 ip routing 后才会激活内部三层路由表。",
          vars: { routing: "ENABLED" },
          state: {
            file: "06_l3_svi.pkt", devices: devs,
            links: [{ from: "pc0", to: "sw", state: "up" }, { from: "sw", to: "pc1", state: "up" }],
            cliLines: [
              { kind: "cmd", p: "SW3560(config)# ", t: "ip routing" },
              { kind: "ok", t: "三层硬件转发引擎已开启！" }
            ]
          }
        },
        {
          line: 8, skelLine: 2,
          title: "2. 创建 interface vlan 10 / 20 → 硬件线速跨 VLAN 互通！",
          detail: "SVI 充当各个 VLAN 的虚拟网关，不需要外接路由器也能高速转发。",
          vars: { svi: "Vlan10, Vlan20" },
          telemetry: { alert: false, text: "✓ 3560 SVI 线速跨 VLAN 路由已就绪！" },
          state: {
            mode: "sim", file: "06_l3_svi.pkt", devices: devs,
            links: [{ from: "pc0", to: "sw", state: "up", active: true }, { from: "sw", to: "pc1", state: "up", active: true }],
            pdus: [{ x: 340, y: 58, label: "L3 ASIC ✓", kind: "ok" }],
            cliLines: [
              { kind: "cmd", p: "SW3560# ", t: "show ip route" },
              { kind: "ok", t: "C  192.168.10.0/24 is directly connected, Vlan10" },
              { kind: "ok", t: "C  192.168.20.0/24 is directly connected, Vlan20" }
            ]
          }
        }
      ];
    }

    player.setSteps(buildSteps());
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 4-1: STP 防环阻塞 (stp-ether/stp-block)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["stp-ether/stp-block"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("▶ 选举 Root Bridge 并阻断环路", "run", function () { pl.setSteps(buildSteps(), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps() {
      var devs = [
        { id: "sw1", kind: "switch", x: 340, y: 45, name: "SW1 (Root)", sub: "prio 4096", hl: true },
        { id: "sw2", kind: "switch", x: 180, y: 148, name: "SW2", sub: "prio 32768" },
        { id: "sw3", kind: "switch", x: 500, y: 148, name: "SW3", sub: "prio 32768" }
      ];
      return [
        {
          line: 2, skelLine: 1,
          title: "1. 三台 2960 成环 → 降低 SW1 优先级选为 Root Bridge",
          detail: "SW1 优先级 4096 最小，成为全网 STP 根桥（Root Bridge）。",
          vars: { root: "SW1", prio: 4096 },
          state: {
            file: "07_stp_triangle.pkt", devices: devs,
            links: [
              { from: "sw1", to: "sw2", state: "up" },
              { from: "sw1", to: "sw3", state: "up" },
              { from: "sw2", to: "sw3", state: "amber", mid: "计算中..." }
            ],
            cliLines: [
              { kind: "cmd", p: "SW1(config)# ", t: "spanning-tree vlan 1 priority 4096" },
              { kind: "dim", t: "STP 正在选举根桥与阻断端口 (约 30 秒收敛)..." }
            ]
          }
        },
        {
          line: 6, skelLine: 2,
          title: "2. 冗余口 SW3 Fa0/2 变为橙灯 BLK → 环路安全消除！",
          detail: "数据包现在只能走无环树路径 SW2↔SW1↔SW3；一旦主干断线，橙灯口会自动转绿接管！",
          vars: { blockedPort: "SW3 Fa0/2 (橙灯)" },
          telemetry: { alert: false, text: "✓ STP 已收敛：橙色 BLK 端口成功防止二层广播风暴！" },
          state: {
            file: "07_stp_triangle.pkt", devices: devs,
            links: [
              { from: "sw1", to: "sw2", state: "up", active: true },
              { from: "sw1", to: "sw3", state: "up", active: true },
              { from: "sw2", to: "sw3", s1: "up", s2: "blk", mid: "BLK 阻塞" }
            ],
            cliLines: [
              { kind: "cmd", p: "SW3# ", t: "show spanning-tree" },
              { kind: "ok", t: "Fa0/1   Root   FWD   19    (绿灯转发)" },
              { kind: "warn", t: "Fa0/2   Altn   BLK   19    (橙灯阻塞防环!)" }
            ]
          }
        }
      ];
    }

    player.setSteps(buildSteps());
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 4-2: EtherChannel LACP (stp-ether/etherchannel)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["stp-ether/etherchannel"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("▶ 捆绑双线为逻辑 Po1", "run", function () { pl.setSteps(buildSteps(), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps() {
      var devs = [
        { id: "sw1", kind: "switch", x: 185, y: 100, name: "SW1", sub: "Po1 (LACP)" },
        { id: "sw2", kind: "switch", x: 495, y: 100, name: "SW2", sub: "Po1 (LACP)" }
      ];
      return [
        {
          line: 2, skelLine: 1,
          title: "1. 将 Fa0/1 与 Fa0/2 加入 channel-group 1 mode active",
          detail: "如果不捆绑，双平行线会被 STP 阻塞掉一半带宽；开启 LACP 主动协商即可合并。",
          vars: { protocol: "LACP", group: 1 },
          state: {
            file: "08_etherchannel.pkt", devices: devs,
            links: [
              { from: "sw1", to: "sw2", p1: "Fa0/1", offset: -12, s1: "up", s2: "blk" },
              { from: "sw1", to: "sw2", p1: "Fa0/2", offset: 12, state: "up" }
            ],
            cliLines: [
              { kind: "cmd", p: "SW1(config-if-range)# ", t: "channel-group 1 mode active" },
              { kind: "dim", t: "正在协商 LACP 链路聚合..." }
            ]
          }
        },
        {
          line: 7, skelLine: 2,
          title: "2. 两条物理线全绿灯 → 逻辑合并为 Po1(SU) 双倍带宽！",
          detail: "show etherchannel summary 出现 Po1(SU) 与 Fa0/1(P) Fa0/2(P)，全部参与负载转发！",
          vars: { Po1: "SU (Up)", bandwidth: "2×" },
          telemetry: { alert: false, text: "✓ EtherChannel Po1 已上线：带宽翻倍且免受 STP 阻断！" },
          state: {
            file: "08_etherchannel.pkt", devices: devs,
            links: [
              { from: "sw1", to: "sw2", p1: "Fa0/1", offset: -12, state: "up", active: true },
              { from: "sw1", to: "sw2", p1: "Fa0/2", offset: 12, state: "up", active: true, mid: "Po1 (2×)" }
            ],
            cliLines: [
              { kind: "cmd", p: "SW1# ", t: "show etherchannel summary" },
              { kind: "ok", t: "1     Po1(SU)   LACP   Fa0/1(P) Fa0/2(P)" }
            ]
          }
        }
      ];
    }

    player.setSteps(buildSteps());
    return player;
  };
})(window.DSL);
