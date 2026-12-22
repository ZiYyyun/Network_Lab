/* ═══════════════════════════════════════════════════════════════
   Cisco Packet Tracer 组网实战实验室 — Labs Module B (Ch 05 - 08)
   Static/Default Route, OSPF/RIPv2, DHCP/NAT/PAT, ACL & SSH
   ═══════════════════════════════════════════════════════════════ */
(function (DSL) {
  "use strict";
  var PT = DSL.PT;

  /* ═══════════════════════════════════════════════════════════════
     LAB 5-1: 静态路由配置 (static-route/static-hop)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["static-route/static-hop"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("✓ 双向静态路由 Ping 通", "run", function () { pl.setSteps(buildSteps(true), true); }));
        bar.appendChild(PT.btn("💥 漏配 R2 回程路由 (有去无回)", "bug", function () { pl.setSteps(buildSteps(false), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps(hasReturn) {
      var devs = [
        { id: "pc0", kind: "pc", x: 75, y: 100, name: "PC0", sub: "192.168.1.10" },
        { id: "r1", kind: "router", x: 235, y: 100, name: "R1", sub: "10.0.0.1" },
        { id: "r2", kind: "router", x: 445, y: 100, name: "R2", sub: "10.0.0.2" },
        { id: "pc1", kind: "pc", x: 605, y: 100, name: "PC1", sub: "192.168.2.10" }
      ];
      if (!hasReturn) {
        return [{
          line: 2, isBug: true, skelLine: 1,
          title: "💥 只配了 R1 去程路由，忘了 R2 回程 → 有去无回 Request timed out！",
          detail: "包成功到了 PC1，但 PC1 回包抵达 R2 时，R2 路由表里根本没有 192.168.1.0/24，当场丢包！",
          vars: { returnRoute: "MISSING 💥" },
          telemetry: { alert: true, text: "💥 回程路由缺失：通信必须双向配齐 ip route！" },
          state: {
            mode: "sim", file: "09_static_route.pkt", devices: devs,
            links: [
              { from: "pc0", to: "r1", state: "up", active: true },
              { from: "r1", to: "r2", p1: "10.0.0.1", p2: "10.0.0.2", state: "up", err: true, mid: "回包丢弃!" },
              { from: "r2", to: "pc1", state: "up" }
            ],
            pdus: [{ x: 445, y: 54, label: "Drop ✕", kind: "err" }],
            cliLines: [
              { kind: "cmd", p: "PC0> ", t: "ping 192.168.2.10" },
              { kind: "err", t: "Request timed out. (R2 查表无 192.168.1.0/24)" }
            ]
          }
        }];
      }
      return [
        {
          line: 2, skelLine: 1,
          title: "1. R1 配静态路由指向 192.168.2.0/24 下一跳 10.0.0.2",
          detail: "告诉 R1：想去 192.168.2.0/24，就把包交给对面 R2 的 10.0.0.2。",
          vars: { R1_route: "192.168.2.0 → 10.0.0.2" },
          state: {
            file: "09_static_route.pkt", devices: devs,
            links: [
              { from: "pc0", to: "r1", state: "up" },
              { from: "r1", to: "r2", p1: "10.0.0.1", p2: "10.0.0.2", state: "up", active: true },
              { from: "r2", to: "pc1", state: "up" }
            ],
            cliLines: [
              { kind: "cmd", p: "R1(config)# ", t: "ip route 192.168.2.0 255.255.255.0 10.0.0.2" },
              { kind: "ok", t: "S   192.168.2.0/24 [1/0] via 10.0.0.2" }
            ]
          }
        },
        {
          line: 5, skelLine: 2,
          title: "2. R2 补齐回程路由 → PC0 ↔ PC1 双向 Ping 通！",
          detail: "show ip route 出现前缀 S 的静态路由条目，绿色信封往返畅通无阻。",
          vars: { R2_route: "192.168.1.0 → 10.0.0.1", ping: "100%" },
          telemetry: { alert: false, text: "✓ 双向静态路由生效：PC0 ↔ PC1 0% 丢包！" },
          state: {
            mode: "sim", file: "09_static_route.pkt", devices: devs,
            links: [
              { from: "pc0", to: "r1", state: "up", active: true },
              { from: "r1", to: "r2", p1: "10.0.0.1", p2: "10.0.0.2", state: "up", active: true },
              { from: "r2", to: "pc1", state: "up", active: true }
            ],
            pdus: [{ x: 340, y: 66, label: "ICMP ✓", kind: "ok" }],
            cliLines: [
              { kind: "cmd", p: "R1# ", t: "show ip route" },
              { kind: "ok", t: "S   192.168.2.0/24 [1/0] via 10.0.0.2" },
              { kind: "ok", t: "PC0> ping 192.168.2.10 -> Reply (0% loss)" }
            ]
          }
        }
      ];
    }

    player.setSteps(buildSteps(true));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 5-2: 默认路由 0.0.0.0/0 (static-route/default-route)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["static-route/default-route"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("▶ 兜底出口 S* 指向 ISP", "run", function () { pl.setSteps(buildSteps(), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps() {
      var devs = [
        { id: "pc0", kind: "pc", x: 100, y: 100, name: "PC0", sub: "192.168.1.10" },
        { id: "edge", kind: "router", x: 330, y: 100, name: "Edge", sub: "S* 0.0.0.0/0", hl: true },
        { id: "isp", kind: "server", x: 565, y: 100, name: "ISP / 8.8.8.8", sub: "203.0.113.2", ok: true }
      ];
      return [
        {
          line: 1, skelLine: 1,
          title: "1. Edge 配置 ip route 0.0.0.0 0.0.0.0 203.0.113.2",
          detail: "把全互联网所有未知目的地一次性甩给 ISP 下一跳 203.0.113.2。",
          vars: { route: "0.0.0.0/0", nextHop: "203.0.113.2" },
          state: {
            file: "10_default_route.pkt", devices: devs,
            links: [{ from: "pc0", to: "edge", state: "up" }, { from: "edge", to: "isp", state: "up", active: true }],
            cliLines: [
              { kind: "cmd", p: "Edge(config)# ", t: "ip route 0.0.0.0 0.0.0.0 203.0.113.2" },
              { kind: "ok", t: "S*  0.0.0.0/0 [1/0] via 203.0.113.2" }
            ]
          }
        },
        {
          line: 4, skelLine: 1,
          title: "2. PC0 ping 8.8.8.8 → 命中 S* 默认路由顺利出海！",
          detail: "Edge 查路由表没找到更精确的 8.8.8.8，自动兜底走 S* 送往 ISP！",
          vars: { dst: "8.8.8.8", matched: "S* 0.0.0.0/0" },
          telemetry: { alert: false, text: "✓ Gateway of last resort 已激活：0.0.0.0/0 → 203.0.113.2" },
          state: {
            mode: "sim", file: "10_default_route.pkt", devices: devs,
            links: [{ from: "pc0", to: "edge", state: "up", active: true }, { from: "edge", to: "isp", state: "up", active: true }],
            pdus: [{ x: 448, y: 66, label: "S* 出海 ✓", kind: "ok" }],
            cliLines: [
              { kind: "cmd", p: "Edge# ", t: "show ip route" },
              { kind: "ok", t: "Gateway of last resort is 203.0.113.2 to network 0.0.0.0" },
              { kind: "ok", t: "S*  0.0.0.0/0 [1/0] via 203.0.113.2" }
            ]
          }
        }
      ];
    }

    player.setSteps(buildSteps());
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 6-1: OSPF Area 0 (dynamic-route/ospf-single)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["dynamic-route/ospf-single"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("▶ 启动 OSPF Area 0 邻居建立", "run", function () { pl.setSteps(buildSteps(), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps() {
      var devs = [
        { id: "pc0", kind: "pc", x: 75, y: 100, name: "PC0", sub: "192.168.1.10" },
        { id: "r1", kind: "router", x: 235, y: 100, name: "R1", sub: "OSPF Area 0", hl: true },
        { id: "r2", kind: "router", x: 445, y: 100, name: "R2", sub: "OSPF Area 0", hl: true },
        { id: "pc1", kind: "pc", x: 605, y: 100, name: "PC1", sub: "192.168.2.10" }
      ];
      return [
        {
          line: 2, skelLine: 1,
          title: "1. 使用反掩码宣告直连网段到 area 0",
          detail: "注意 OSPF 的 network 命令跟的是反掩码：/24 → 0.0.0.255，/30 → 0.0.0.3。",
          vars: { area: 0, wildcard: "0.0.0.255" },
          state: {
            file: "11_ospf_area0.pkt", devices: devs,
            links: [
              { from: "pc0", to: "r1", state: "up" },
              { from: "r1", to: "r2", state: "up", active: true, mid: "OSPF Hello" },
              { from: "r2", to: "pc1", state: "up" }
            ],
            cliLines: [
              { kind: "cmd", p: "R1(config-router)# ", t: "network 192.168.1.0 0.0.0.255 area 0" },
              { kind: "cmd", p: "R1(config-router)# ", t: "network 10.0.0.0 0.0.0.3 area 0" }
            ]
          }
        },
        {
          line: 8, skelLine: 1,
          title: "2. 邻接达到 FULL → 路由表自动学到前缀 O 路由！",
          detail: "不必再手敲 ip route，R1 自动学会 O 192.168.2.0/24 [110/2] via 10.0.0.2。",
          vars: { state: "FULL", AD: 110 },
          telemetry: { alert: false, text: "✓ OSPF 邻居已达 FULL，路由表自动下发 O 条目！" },
          state: {
            file: "11_ospf_area0.pkt", devices: devs,
            links: [
              { from: "pc0", to: "r1", state: "up" },
              { from: "r1", to: "r2", state: "up", active: true, mid: "FULL" },
              { from: "r2", to: "pc1", state: "up" }
            ],
            cliLines: [
              { kind: "cmd", p: "R1# ", t: "show ip ospf neighbor" },
              { kind: "ok", t: "10.0.0.2   1   FULL/DR   00:00:34   10.0.0.2   Gi0/1" },
              { kind: "cmd", p: "R1# ", t: "show ip route" },
              { kind: "ok", t: "O   192.168.2.0/24 [110/2] via 10.0.0.2, GigabitEthernet0/1" }
            ]
          }
        }
      ];
    }

    player.setSteps(buildSteps());
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 6-2: RIPv2 (dynamic-route/rip-v2)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["dynamic-route/rip-v2"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("▶ 开启 RIPv2 并关闭自动汇总", "run", function () { pl.setSteps(buildSteps(), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps() {
      var devs = [
        { id: "r1", kind: "router", x: 195, y: 100, name: "R1", sub: "RIPv2 (AD 120)" },
        { id: "r2", kind: "router", x: 485, y: 100, name: "R2", sub: "192.168.2.0/24" }
      ];
      return [
        {
          line: 3, skelLine: 1,
          title: "1. version 2 + no auto-summary 精准传递无类子网",
          detail: "RIPv2 改用组播 224.0.0.9 更新并携带子网掩码，关闭自动汇总避免主类粗暴合并。",
          vars: { version: 2, multicast: "224.0.0.9" },
          state: {
            file: "12_rip_v2.pkt", devices: devs,
            links: [{ from: "r1", to: "r2", state: "up", active: true, mid: "RIPv2" }],
            cliLines: [
              { kind: "cmd", p: "R1(config-router)# ", t: "version 2" },
              { kind: "cmd", p: "R1(config-router)# ", t: "no auto-summary" },
              { kind: "cmd", p: "R1(config-router)# ", t: "network 192.168.1.0" }
            ]
          }
        },
        {
          line: 6, skelLine: 1,
          title: "2. show ip route 出现 R 前缀路由 [120/1]",
          detail: "管理距离 AD=120，度量值 metric=1（跳数 1）。",
          vars: { prefix: "R", AD: 120, hops: 1 },
          telemetry: { alert: false, text: "✓ RIPv2 收敛完成：学到 R 192.168.2.0/24 [120/1]" },
          state: {
            file: "12_rip_v2.pkt", devices: devs,
            links: [{ from: "r1", to: "r2", state: "up", active: true, mid: "1 hop" }],
            cliLines: [
              { kind: "cmd", p: "R1# ", t: "show ip route" },
              { kind: "ok", t: "R   192.168.2.0/24 [120/1] via 10.0.0.2, GigabitEthernet0/1" }
            ]
          }
        }
      ];
    }

    player.setSteps(buildSteps());
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 7-1: DHCP 地址池与 DORA (dhcp-nat/dhcp-pool)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["dhcp-nat/dhcp-pool"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("▶ 演示 DHCP DORA 四步取址", "run", function () { pl.setSteps(buildSteps(), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps() {
      var devs = [
        { id: "r1", kind: "router", x: 185, y: 100, name: "R1 (DHCP)", sub: "Pool: OFFICE", hl: true },
        { id: "pc", kind: "pc", x: 495, y: 100, name: "PC0", sub: stSub("0.0.0.0"), ok: false }
      ];
      function stSub(ip) { return ip; }
      var steps = [
        {
          line: 2, skelLine: 2,
          title: "1. 在 R1 创建 excluded-address 与 DHCP Pool OFFICE",
          detail: "先保留 192.168.10.1~10 不发给客户机，防止网关 IP 冲突。",
          vars: { pool: "OFFICE", excluded: ".1-.10" },
          state: {
            file: "13_dhcp_dora.pkt", devices: devs,
            links: [{ from: "r1", to: "pc", state: "up" }],
            cliLines: [
              { kind: "cmd", p: "R1(config)# ", t: "ip dhcp excluded-address 192.168.10.1 192.168.10.10" },
              { kind: "cmd", p: "R1(dhcp-config)# ", t: "network 192.168.10.0 255.255.255.0" }
            ]
          }
        },
        {
          line: 3, skelLine: 2,
          title: "2. PC0 广播 Discover → R1 回复 Offer (提议 .11)",
          detail: "PC0 刚切到 DHCP 还没 IP，只好发广播呼救；R1 挑出首个空闲 IP 192.168.10.11 报价。",
          vars: { step: "D → O", offer: "192.168.10.11" },
          state: {
            mode: "sim", file: "13_dhcp_dora.pkt", devices: devs,
            links: [{ from: "r1", to: "pc", state: "up", active: true }],
            pdus: [{ x: 340, y: 66, label: "DHCP Offer", kind: "arp" }],
            cliLines: [
              { kind: "dim", t: "PC0 -> Broadcast: DHCP Discover" },
              { kind: "ok", t: "R1  -> PC0:       DHCP Offer (192.168.10.11/24)" }
            ]
          }
        },
        {
          line: 6, skelLine: 2,
          title: "3. Request → ACK：PC0 成功拿下 192.168.10.11！",
          detail: "show ip dhcp binding 立刻记录下 PC0 的 IP 与 MAC 租约绑定。",
          vars: { assignedIP: "192.168.10.11", gw: "192.168.10.1" },
          telemetry: { alert: false, text: "✓ DHCP request successful！PC0 已获配 192.168.10.11/24" },
          state: {
            mode: "sim", file: "13_dhcp_dora.pkt",
            devices: [
              { id: "r1", kind: "router", x: 185, y: 100, name: "R1 (DHCP)", sub: "Pool: OFFICE", hl: true },
              { id: "pc", kind: "pc", x: 495, y: 100, name: "PC0", sub: "192.168.10.11 ✓", ok: true }
            ],
            links: [{ from: "r1", to: "pc", state: "up", active: true }],
            pdus: [{ x: 340, y: 66, label: "DHCP ACK ✓", kind: "ok" }],
            cliLines: [
              { kind: "cmd", p: "R1# ", t: "show ip dhcp binding" },
              { kind: "ok", t: "192.168.10.11   0001.42A1.88C2   Automatic" }
            ]
          }
        }
      ];
      return steps;
    }

    player.setSteps(buildSteps());
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 7-2: NAT / PAT overload (dhcp-nat/nat-pat)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["dhcp-nat/nat-pat"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("▶ 演示 PAT 端口复用转换", "run", function () { pl.setSteps(buildSteps(), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps() {
      var devs = [
        { id: "pc", kind: "pc", x: 95, y: 100, name: "PC0", sub: "192.168.10.10" },
        { id: "r1", kind: "router", x: 340, y: 100, name: "R1 (NAT)", sub: "in=g0/0 out=g0/1", hl: true },
        { id: "srv", kind: "server", x: 585, y: 100, name: "Web Server", sub: "8.8.8.8:80", ok: true }
      ];
      return [
        {
          line: 4, skelLine: 1,
          title: "1. 标定内网口 ip nat inside 与外网口 ip nat outside",
          detail: "方向标反一个包都翻不出去：接内网 PC 的 Gi0/0 是 inside，接公网的 Gi0/1 是 outside。",
          vars: { inside: "Gi0/0", outside: "Gi0/1" },
          state: {
            file: "14_nat_pat.pkt", devices: devs,
            links: [
              { from: "pc", to: "r1", p2: "inside", state: "up" },
              { from: "r1", to: "srv", p1: "outside", state: "up" }
            ],
            cliLines: [
              { kind: "cmd", p: "R1(config-if)# ", t: "ip nat inside   ! Gi0/0" },
              { kind: "cmd", p: "R1(config-if)# ", t: "ip nat outside  ! Gi0/1" }
            ]
          }
        },
        {
          line: 7, skelLine: 2,
          title: "2. overload 端口复用：私网 :1024 → 公网 203.0.113.1:1024",
          detail: "show ip nat translations 清晰列出 Inside local 与 Inside global 的一对一端口映射！",
          vars: { translated: "203.0.113.1:1024" },
          telemetry: { alert: false, text: "✓ PAT overload 生效：多台内网 PC 共享 203.0.113.1 出海！" },
          state: {
            mode: "sim", file: "14_nat_pat.pkt", devices: devs,
            links: [
              { from: "pc", to: "r1", p2: "inside", state: "up", active: true },
              { from: "r1", to: "srv", p1: "outside", state: "up", active: true }
            ],
            pdus: [{ x: 462, y: 66, label: "203.0.113.1", kind: "ok" }],
            cliLines: [
              { kind: "cmd", p: "R1# ", t: "show ip nat translations" },
              { kind: "ok", t: "Pro  Inside global       Inside local         Outside local" },
              { kind: "ok", t: "tcp  203.0.113.1:1024    192.168.10.10:1024   8.8.8.8:80" }
            ]
          }
        }
      ];
    }

    player.setSteps(buildSteps());
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 8-1: 扩展 ACL 拦截 HTTP (acl-ssh/acl-std-ext)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["acl-ssh/acl-std-ext"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("💥 发起 HTTP (80) → 被 ACL 拦截", "bug", function () { pl.setSteps(buildSteps("http"), true); }));
        bar.appendChild(PT.btn("✓ 发起 Ping (ICMP) → 放行通过", "run", function () { pl.setSteps(buildSteps("icmp"), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps(kind) {
      var devs = [
        { id: "pc", kind: "pc", x: 95, y: 100, name: "PC0", sub: "192.168.10.10" },
        { id: "r1", kind: "router", x: 340, y: 100, name: "R1 (ACL 100)", sub: "g0/0 IN", err: kind === "http", hl: kind !== "http" },
        { id: "srv", kind: "server", x: 585, y: 100, name: "Server0", sub: "10.1.1.10 :80" }
      ];
      if (kind === "http") {
        return [{
          line: 2, isBug: true, skelLine: 1,
          title: "💥 命中第 1 条 deny tcp ... eq 80 → HTTP 请求在 R1 被拦下！",
          detail: "ACL 自上而下匹配，PC0 访问 Server0 的 80 端口精确撞上拒绝规则，matches 计数 +1。",
          vars: { rule: "DENY tcp eq 80", matches: "+1" },
          telemetry: { alert: true, text: "💥 ACL 100 成功拦截 HTTP(80) 访问！" },
          state: {
            mode: "sim", file: "15_extended_acl.pkt", devices: devs,
            links: [
              { from: "pc", to: "r1", p2: "in ACL", state: "up", active: true },
              { from: "r1", to: "srv", state: "up", err: true }
            ],
            pdus: [{ x: 340, y: 54, label: "DENY:80 ✕", kind: "err" }],
            cliLines: [
              { kind: "cmd", p: "R1# ", t: "show access-lists" },
              { kind: "err", t: "10 deny tcp host 192.168.10.10 host 10.1.1.10 eq 80 (4 match(es))" }
            ]
          }
        }];
      }
      return [{
        line: 3, skelLine: 2,
        title: "✓ Ping 未命中 deny 规则 → 命中 permit ip any any 顺利放行！",
        detail: "幸好补写了末尾 permit ip any any，否则隐藏的 implicit deny 会把 ping 也一起杀掉！",
        vars: { rule: "PERMIT ip any any", status: "ALLOWED" },
        telemetry: { alert: false, text: "✓ ICMP Ping 匹配 permit ip any any 放行成功！" },
        state: {
          mode: "sim", file: "15_extended_acl.pkt", devices: devs,
          links: [
            { from: "pc", to: "r1", p2: "in ACL", state: "up", active: true },
            { from: "r1", to: "srv", state: "up", active: true }
          ],
          pdus: [{ x: 462, y: 66, label: "ICMP Permit ✓", kind: "ok" }],
          cliLines: [
            { kind: "cmd", p: "R1# ", t: "show access-lists" },
            { kind: "dim", t: "10 deny tcp host 192.168.10.10 host 10.1.1.10 eq 80" },
            { kind: "ok", t: "20 permit ip any any (4 match(es))" }
          ]
        }
      }];
    }

    player.setSteps(buildSteps("http"));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 8-2: SSH 加密远程管理 (acl-ssh/ssh-mgmt)
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["acl-ssh/ssh-mgmt"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(PT.btn("▶ 演示 SSH 加密登录 R1", "run", function () { pl.setSteps(buildSteps(), true); }));
      },
      renderCanvas: function (st, step, pl) {
        pl.elCanvas.innerHTML = PT.render(st);
      }
    });

    function buildSteps() {
      var devs = [
        { id: "pc", kind: "pc", x: 155, y: 100, name: "PC0 (Admin)", sub: "ssh -l admin", ok: true },
        { id: "r1", kind: "router", x: 515, y: 100, name: "R1", sub: "SSHv2 / RSA 1024", hl: true }
      ];
      return [
        {
          line: 3, skelLine: 1,
          title: "1. 先配 hostname + ip domain-name 再生成 RSA 密钥",
          detail: "缺一不可，否则 IOS 会拒绝执行 crypto key generate rsa。",
          vars: { domain: "lab.local", key: "RSA 1024" },
          state: {
            file: "16_ssh_mgmt.pkt", devices: devs,
            links: [{ from: "pc", to: "r1", state: "up" }],
            cliLines: [
              { kind: "cmd", p: "R1(config)# ", t: "ip domain-name lab.local" },
              { kind: "cmd", p: "R1(config)# ", t: "crypto key generate rsa" },
              { kind: "ok", t: "% SSH-5-ENABLED: SSH 1.99 has been enabled" }
            ]
          }
        },
        {
          line: 8, skelLine: 1,
          title: "2. line vty 0 4 启用 login local 与 transport input ssh",
          detail: "旧的明文 Telnet 被彻底禁用，PC0 使用 ssh -l admin 192.168.10.1 安全加密登录！",
          vars: { transport: "SSH only", telnet: "BLOCKED" },
          telemetry: { alert: false, text: "✓ SSH 加密管理通道已建立，明文 Telnet 已禁用！" },
          state: {
            mode: "sim", file: "16_ssh_mgmt.pkt", devices: devs,
            links: [{ from: "pc", to: "r1", state: "up", active: true, mid: "SSH :22 🔒" }],
            pdus: [{ x: 335, y: 66, label: "SSH 密文 ✓", kind: "ok" }],
            cliLines: [
              { kind: "cmd", p: "PC0> ", t: "ssh -l admin 192.168.10.1" },
              { kind: "ok", t: "Password: ********" },
              { kind: "ok", t: "R1>   (加密远程会话已连接成功!)" }
            ]
          }
        }
      ];
    }

    player.setSteps(buildSteps());
    return player;
  };
})(window.DSL);
