/* ═══════════════════════════════════════════════════════════════
   PT-01 · 思科助手 — 全局可拖拽悬浮交互伴侣（Cisco Packet Tracer 版）
   ═══════════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";

  var DSL = global.DSL;
  var esc = DSL.esc;

  var CHAPTER_INTRO = {
    "pt-basics":     "打开 Packet Tracer 的第一步：看懂线缆红绿灯号，熟练切换 <code>&gt; / # / (config)# / (config-if)#</code> 四大模式。",
    "switch-vlan":   "Access 口接 PC 划分隔离部门；交换机之间一定要用 <code>Trunk</code> 干道透传 802.1Q 标签！",
    "inter-vlan":    "跨 VLAN 互通两大经典方案：路由器单臂路由 <code>encapsulation dot1Q</code> 与 3560 三层交换 <code>ip routing + SVI</code>。",
    "stp-ether":     "看到三角组网里的<b>橙色灯</b>别慌，那是 STP 在防广播风暴；想翻倍带宽就上 LACP <code>EtherChannel</code>！",
    "static-route":  "静态路由永远记住四个字：<b>双向配齐</b>！漏了回程路由，数据包只能有去无回。",
    "dynamic-route": "<code>OSPF</code> 用反掩码进 Area 0 邻居变 FULL；<code>RIPv2</code> 记得关掉自动汇总 <code>no auto-summary</code>！",
    "dhcp-nat":      "DHCP 自动给 PC 发地址（别忘了 <code>excluded-address</code>）；NAT 加 <code>overload</code> 让全网共享一个公网 IP！",
    "acl-ssh":       "ACL 末尾永远藏着一条看不见的 <code>deny any</code>；远程管理设备请用 <code>SSH</code> 替代明文 Telnet。"
  };

  var SUBLAB_INSIGHT = {
    "pt-basics/cli-modes": { enter: "跟着提示符一路敲到 <code>R1(config-if)#</code>，用 <code>no shutdown</code> 把红灯点亮成绿灯！", aha: "路由器端口默认关闭（红灯），交换机端口默认开启（绿灯）。", trap: "配置完别忘了特权模式下敲 <code>wr</code>（<code>copy run start</code>）保存，否则重启全丢！" },
    "pt-basics/pc-ping": { enter: "切到 <code>Simulation</code> 模式看绿色信封 ICMP 在 PC0 ↔ Switch0 ↔ PC1 间往返。", aha: "首次 ping 不通第 1 个包很正常，那是设备正在先发 ARP 问 MAC 地址！", trap: "ping 之前先用 <code>ipconfig</code> 核对子网掩码是不是同一个网段。" },
    "switch-vlan/vlan-access": { enter: "在 2960 创建 VLAN 10/20 并用 <code>switchport access vlan</code> 绑端口。", aha: "VLAN 在二层隔离广播域：同 VLAN 互通，跨 VLAN 直接丢弃。", trap: "用 <code>show vlan brief</code> 检查端口有没有绑错 VLAN！" },
    "switch-vlan/trunk-8021q": { enter: "两台交换机互联的 Gi0/1 都设 <code>switchport mode trunk</code>。", aha: "帧经过 Trunk 时会贴上 4B <code>802.1Q Tag</code>（携带 VLAN ID）!", trap: "只有一端设 trunk 另一端留 access，跨交换机 VLAN 必定失败。" },
    "inter-vlan/roas": { enter: "把 R1 的物理口 Gi0/0 拆成 <code>.10</code> 和 <code>.20</code> 两个逻辑子接口。", aha: "子接口必须<b>先</b>敲 <code>encapsulation dot1Q 10</code> 才能配 IP 地址！", trap: "交换机接向 R1 的那个端口一定要配成 <code>trunk</code> 模式！" },
    "inter-vlan/l3-svi": { enter: "3560 三层交换机配 <code>interface vlan 10/20</code> 作为部门网关。", aha: "三层交换硬件 ASIC 转发，性能远超单臂路由单线瓶颈。", trap: "最常漏的命令：全局 <code>ip routing</code> 没开，SVI 之间永远不通！" },
    "stp-ether/stp-block": { enter: "三台 2960 成环时，调低 SW1 priority 让它成为 Root Bridge。", aha: "SW3 Fa0/2 亮橙灯是 STP 正常阻断防环（Alternate BLK）！", trap: "剪断主连线后橙灯备用口会自动转绿接管流量。" },
    "stp-ether/etherchannel": { enter: "用 <code>channel-group 1 mode active</code> 把双线捆绑为 Po1。", aha: "逻辑上只算一条线，既躲过 STP 阻断又让带宽翻倍！", trap: "先用 <code>show etherchannel summary</code> 确认看到 <code>Po1(SU)</code>。" },
    "static-route/static-hop": { enter: "R1 与 R2 必须各自指路对方的 LAN 网段。", aha: "口诀：<code>ip route 目的网段 掩码 下一跳IP</code>。", trap: "点击「💥 漏配回程路由」看看为什么 80% 的静态路由实验都是有去无回！" },
    "static-route/default-route": { enter: "边缘路由器用 <code>0.0.0.0 0.0.0.0 ISP_IP</code> 兜底所有未知流量。", aha: "<code>show ip route</code> 看到 <code>S*</code> 就代表默认路由生效啦！", trap: "默认路由前缀最短（/0），永远只在具体路由失配时才走。" },
    "dynamic-route/ospf-single": { enter: "启用 <code>router ospf 1</code> 用反掩码宣告直连网段到 <code>area 0</code>。", aha: "反掩码 = 子网掩码按位取反（/24 → <code>0.0.0.255</code>）。", trap: "确认 <code>show ip ospf neighbor</code> 达到 <code>FULL</code> 状态！" },
    "dynamic-route/rip-v2": { enter: "启用 <code>version 2</code> 并 <code>no auto-summary</code>，让路由表学到 <code>R</code>。", aha: "RIPv2 用组播 <code>224.0.0.9</code> 传播且支持 VLSM 子网掩码。", trap: "最大有效跳数是 15，16 视为不可达。" },
    "dhcp-nat/dhcp-pool": { enter: "R1 变身 DHCP 服务器，PC0 切到 DHCP 观察 DORA 四步包。", aha: "顺序口诀 D-O-R-A：<code>Discover → Offer → Request → ACK</code>。", trap: "务必用 <code>ip dhcp excluded-address</code> 把网关 IP 排除出去！" },
    "dhcp-nat/nat-pat": { enter: "标定 <code>inside/outside</code>，加上 <code>overload</code> 开启端口复用 PAT。", aha: "用 <code>show ip nat translations</code> 直接查看私网↔公网映射。", trap: "inside 与 outside 标反一个包都出不去！" },
    "acl-ssh/acl-std-ext": { enter: "扩展 ACL 100 精确禁止 HTTP(80)，同时放行其他 ICMP 流量。", aha: "ACL 严格自上而下匹配，命中即止，并记录 <code>(matches)</code> 计数！", trap: "忘了写 <code>permit ip any any</code> 会触发末尾隐藏的隐式全拒绝！" },
    "acl-ssh/ssh-mgmt": { enter: "生成 RSA 密钥 + 本地账号 + VTY 仅允许 SSH 登录。", aha: "用 <code>transport input ssh</code> 彻底封堵明文 Telnet 窃听风险！", trap: "生成 RSA 前必须先配置 <code>hostname</code> 和 <code>ip domain-name</code>。" }
  };

  var JOKES = [
    "在 Packet Tracer 里遇到红灯？先别怀疑人生，问问自己敲 <code>no shutdown</code> 了吗！",
    "ACL 配完连自己都 ping 不通了？八成又是忘了补末尾那句 <code>permit ip any any</code>！",
    "按住我的顶栏可以随意拖拽，点「🎬 字幕」还能切到底部宽屏字幕条模式~"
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
    var currentMood = "guide", currentRoute = "pt-basics/cli-modes", subtitleMode = false, minimized = false, jokeIdx = 0;

    function wrapBouncyHtml(html, stepMs) {
      var tokens = String(html || "").match(/<[^>]+>|&[a-zA-Z0-9#]+;|[\s\S]/g) || [];
      var ms = stepMs || 13, charIdx = 0, out = "";
      for (var i = 0; i < tokens.length; i++) {
        var tk = tokens[i];
        if (tk.charAt(0) === "<" || tk === " " || tk === "\t" || tk === "\n") out += tk;
        else { out += '<span class="cp-char" style="--cd:' + (Math.min(charIdx, 52) * ms) + 'ms">' + tk + "</span>"; charIdx++; }
      }
      return out;
    }

    function init() {
      var root = typeof document !== "undefined" && document.getElementById("companion-root");
      if (!root) return;
      root.innerHTML =
        '<aside id="companion-pod" class="companion-pod" aria-label="思科助手对话框">' +
          '<div class="cp-topbar" id="cp-drag-bar" title="按住可任意拖动对话框位置">' +
            '<div class="cp-agent-id"><span class="cp-live-dot"></span><span>' + wrapBouncyHtml("PT-01 · 思科助手", 22) + '</span><span class="cp-context-tag" id="cp-tag">IOS 导览</span></div>' +
            '<div class="cp-win-btns"><button type="button" class="cp-icon-btn" id="cp-mode-btn">🎬 字幕</button><button type="button" class="cp-icon-btn" id="cp-min-btn">－</button></div>' +
          "</div>" +
          '<div class="cp-body">' +
            '<div class="cp-avatar-wrap" id="cp-avatar" title="戳我试试彩蛋">' + buildAvatarSVG() + "</div>" +
            '<div class="cp-content-col"><div class="cp-speech" id="cp-speech">' + wrapBouncyHtml("正在启动 Packet Tracer...", 20) + "</div></div>" +
          "</div>" +
          '<div class="cp-footer">' +
            '<button type="button" class="cp-chip" id="cp-btn-aha">💡 一句话秒懂</button>' +
            '<button type="button" class="cp-chip chip-danger" id="cp-btn-trap">⚡ 排障/常见坑</button>' +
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

      _bindDragging(); _bindControls(); _bindEyeTracking(); _bindEvents();
    }

    function setMood(mood) {
      currentMood = mood || "guide";
      if (!podEl || !eyesEl || !mouthEl || !bulbEl) return;
      podEl.classList.remove("mood-warn", "mood-party", "mood-eureka");
      if (mood === "warn" || mood === "party" || mood === "eureka") podEl.classList.add("mood-" + mood);
      if (mood === "warn") {
        bulbEl.setAttribute("fill", "#FB7185");
        eyesEl.innerHTML = '<text x="24" y="35" text-anchor="middle" fill="#FB7185" font-size="14" font-weight="900">!</text><text x="40" y="35" text-anchor="middle" fill="#FB7185" font-size="14" font-weight="900">!</text>';
        mouthEl.setAttribute("d", "M 26 41 Q 32 36.5 38 41"); mouthEl.setAttribute("stroke", "#FB7185");
      } else if (mood === "eureka" || mood === "party") {
        bulbEl.setAttribute("fill", "#BEF264");
        eyesEl.innerHTML = '<text x="24" y="35" text-anchor="middle" fill="#BEF264" font-size="13" font-weight="900">✦</text><text x="40" y="35" text-anchor="middle" fill="#BEF264" font-size="13" font-weight="900">✦</text>';
        mouthEl.setAttribute("d", "M 25 38 Q 32 44 39 38"); mouthEl.setAttribute("stroke", "#BEF264");
      } else {
        bulbEl.setAttribute("fill", "#BEF264");
        eyesEl.innerHTML = '<circle class="cp-pupil" cx="24" cy="31" r="3.8" fill="#BEF264"/><circle class="cp-pupil" cx="40" cy="31" r="3.8" fill="#BEF264"/>';
        mouthEl.setAttribute("d", "M 27 39 Q 32 42.5 37 39"); mouthEl.setAttribute("stroke", "#BEF264");
      }
    }

    function say(opts) {
      if (!speechEl || !podEl) return;
      if (tagEl) tagEl.textContent = opts.tag || "Packet Tracer";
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
      if (modeBtn) modeBtn.addEventListener("click", function (e) {
        e.stopPropagation(); subtitleMode = !subtitleMode; podEl.classList.toggle("subtitle-mode", subtitleMode);
        modeBtn.textContent = subtitleMode ? "💬 卡片" : "🎬 字幕";
        if (subtitleMode) { var w = Math.min(740, (global.innerWidth || 1200) - 32); podEl.style.left = Math.max(16, Math.round(((global.innerWidth || 1200) - w) / 2)) + "px"; podEl.style.top = ""; podEl.style.right = "auto"; podEl.style.bottom = "18px"; }
        else { podEl.style.left = ""; podEl.style.top = ""; podEl.style.right = "24px"; podEl.style.bottom = "22px"; }
        DSL.Audio.pop();
      });
      if (minBtn) minBtn.addEventListener("click", function (e) { e.stopPropagation(); minimized = true; podEl.classList.add("minimized"); podEl.style.left = ""; podEl.style.top = ""; podEl.style.right = "22px"; podEl.style.bottom = "22px"; });
      if (avatarWrap) avatarWrap.addEventListener("click", function () {
        if (podEl._wasDragged) return;
        if (minimized) { minimized = false; podEl.classList.remove("minimized"); return; }
        say({ tag: "🎲 机房彩蛋", mood: "party", html: JOKES[jokeIdx++ % JOKES.length] });
      });
      if (ahaBtn) ahaBtn.addEventListener("click", function () { var info = SUBLAB_INSIGHT[currentRoute] || {}; say({ tag: "💡 一句话秒懂", mood: "eureka", html: info.aha || "盯紧连线红橙绿灯号与 show 命令输出！" }); });
      if (trapBtn) trapBtn.addEventListener("click", function () {
        var bugBtn = typeof document !== "undefined" && document.querySelector("#wb-case-bar .bug-btn");
        if (bugBtn && !bugBtn.classList.contains("active")) { bugBtn.click(); return; }
        var info = SUBLAB_INSIGHT[currentRoute] || {};
        say({ tag: "⚡ 常见排障坑", mood: "warn", html: info.trap || "检查 no shutdown、Trunk 模式、回程路由和 ACL 隐式拒绝！" });
      });
      if (quizBtn) quizBtn.addEventListener("click", function () { var g = typeof document !== "undefined" && document.getElementById("guess-mount"); if (g && g.scrollIntoView) g.scrollIntoView({ behavior: "smooth", block: "center" }); say({ tag: "🎯 随堂挑战", mood: "eureka", html: "来试试下方的<strong>「先猜一下」</strong>！" }); });
    }

    function _bindDragging() {
      var dragBar = document.getElementById("cp-drag-bar");
      if (!dragBar || !podEl || !podEl.addEventListener) return;
      var dragging = false, startX = 0, startY = 0, origLeft = 0, origTop = 0;
      podEl.addEventListener("pointerdown", function (e) {
        if (e.target && e.target.closest && e.target.closest("button")) return;
        if (!minimized && !(e.target && e.target.closest && e.target.closest("#cp-drag-bar"))) return;
        var rect = podEl.getBoundingClientRect(); dragging = true; podEl._wasDragged = false;
        startX = e.clientX; startY = e.clientY; origLeft = rect.left; origTop = rect.top;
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
      });
      function endDrag(e) { if (!dragging) return; dragging = false; podEl.classList.remove("is-dragging"); setTimeout(function () { podEl._wasDragged = false; }, 60); }
      podEl.addEventListener("pointerup", endDrag); podEl.addEventListener("pointercancel", endDrag);
    }

    function _bindEyeTracking() {
      if (typeof document === "undefined" || !document.addEventListener) return;
      document.addEventListener("pointermove", function (e) {
        if (currentMood !== "guide" || !podEl || !eyesEl) return;
        var r = podEl.getBoundingClientRect(); if (!r.width) return;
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
        say({ tag: "第 " + p.chapter.num + " 章 · " + p.sublab.title, mood: "guide", html: (p.chapterChanged && CHAPTER_INTRO[p.chapter.id] ? CHAPTER_INTRO[p.chapter.id] + "<br/>" : "") + (info.enter || "") });
      });
      DSL.on("stepChange", function (p) {
        var st = p.step; if (!st) return;
        say({ tag: (st.isBug ? "💥 故障/拦截 · " : "IOS 步骤 ") + (p.idx + 1) + "/" + p.total, mood: st.isBug ? "warn" : (p.idx === p.total - 1 ? "eureka" : "think"), html: "<strong>" + esc(st.title) + "</strong>：" + esc(st.detail) });
      });
      DSL.on("quizAttempt", function (p) {
        say(p.correct ? { tag: "🎉 配置正确！", mood: "party", html: "<strong>" + esc(p.feedback) + "</strong>" } : { tag: "🤔 再看一眼拓扑", mood: "think", html: "<strong>" + esc(p.feedback) + "</strong>" });
      });
      DSL.on("topAction", function (p) { say({ tag: p.tag || "控制台", mood: p.mood || "guide", html: p.html || "" }); });
      DSL.on("copyCode", function (p) { say({ tag: "📋 CLI 已复制", mood: "eureka", html: "已复制 <code>" + esc(p.sublab.fileName) + "</code>，直接粘贴进 Packet Tracer 设备 CLI 实操！" }); });
    }

    return { init: init, say: say, wrapBouncyHtml: wrapBouncyHtml };
  })();
})(window);
