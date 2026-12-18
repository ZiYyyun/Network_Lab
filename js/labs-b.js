/* ═══════════════════════════════════════════════════════════════
   Computer Networks Interactive Lab — Labs Module B (Ch 05 - 08)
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

  // Helper: 2-column Timeline Diagram SVG (Client <-> Server)
  function renderTimeline(st) {
    var h = Math.max(185, 65 + (st.msgs || []).length * 42);
    var svg = SVG.el("svg", { viewBox: "0 0 700 " + h, class: "mem-svg", style: "width:100%;height:" + h + "px;" });
    svg.appendChild(SVG.defs());

    // Lifelines
    svg.appendChild(SVG.el("line", { x1: 155, y1: 42, x2: 155, y2: h - 14, stroke: "#cbd5e1", "stroke-width": "2.4", "stroke-dasharray": "5 4" }));
    svg.appendChild(SVG.el("line", { x1: 545, y1: 42, x2: 545, y2: h - 14, stroke: "#cbd5e1", "stroke-width": "2.4", "stroke-dasharray": "5 4" }));

    // Endpoints
    var ends = [
      { x: 155, title: st.leftName || "Client",  state: st.leftState,  col: st.leftBug ? "#f43f5e" : "#6d5ce7" },
      { x: 545, title: st.rightName || "Server", state: st.rightState, col: st.rightBug ? "#f43f5e" : "#84cc16" }
    ];
    ends.forEach(function (e) {
      svg.appendChild(SVG.el("rect", { x: e.x - 88, y: 8, width: 176, height: 34, rx: 9, fill: "#0f172a", stroke: e.col, "stroke-width": "2" }));
      svg.appendChild(SVG.el("text", { x: e.x, y: 29, "text-anchor": "middle", "font-size": "11.5", "font-family": "var(--font-mono)", "font-weight": "700", fill: "#fff" }, e.title + " [" + e.state + "]"));
    });

    (st.msgs || []).forEach(function (m, i) {
      var y1 = 66 + i * 40;
      var y2 = y1 + 18;
      var x1 = m.dir === "R" ? 160 : 540;
      var x2 = m.dir === "R" ? 536 : 164;
      var col = m.bug ? "#f43f5e" : (m.dir === "R" ? "#6d5ce7" : "#65a30d");
      var marker = m.bug ? "url(#arr-rose)" : (m.dir === "R" ? "url(#arr-lav)" : "url(#arr-lime)");
      svg.appendChild(SVG.el("line", {
        x1: x1, y1: y1, x2: x2, y2: y2,
        stroke: col, "stroke-width": m.active ? "3.2" : "2",
        class: m.active ? "svg-flow-edge" : "",
        "marker-end": marker
      }));
      svg.appendChild(SVG.el("text", {
        x: 350, y: (y1 + y2) / 2 - 5,
        "text-anchor": "middle", "font-size": "11", "font-family": "var(--font-mono)",
        "font-weight": m.active ? "800" : "600", fill: col
      }, m.label));
    });
    return svg;
  }

  /* ═══════════════════════════════════════════════════════════════
     LAB 5-1: TCP 三次握手与失效 SYN 灾难 (tcp-conn/handshake) — 7 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["tcp-conn/handshake"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("🤝 正常三次握手", "primary", function () {
          pl.loadSteps(buildSteps("normal"), true);
        }));
        bar.appendChild(makeBtn("💥 若只有两次握手 (失效 SYN 灾难)", "danger", function () {
          pl.loadSteps(buildSteps("twoway"), true);
        }));
      },
      renderCanvas: function (st) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:12px;";
        wrap.appendChild(renderTimeline(st));
        return wrap;
      }
    });

    function buildSteps(mode) {
      if (mode === "twoway") {
        return [
          {
            line: 5, skelLine: 1, isBug: true,
            title: "1. 💥 历史幽灵 SYN 迟到：Server 直接误开 ESTABLISHED！",
            detail: "客户端早就关闭旧请求了，迷路半分钟的旧 SYN (seq=50) 此时突然抵达服务端。若协议只有两次握手，Server 发完 SYN+ACK 就单方面进入 ESTABLISHED 傻等客户端发数据！",
            vars: { Server: "ESTABLISHED 💥", Client: "CLOSED (不认账)", leakedMem: "Socket 永久占用!" },
            rightBug: true,
            state: {
              leftState: "CLOSED", rightState: "ESTABLISHED!", rightBug: true,
              msgs: [
                { dir: "R", label: "Stale SYN, seq=50 (滞留30s后到达!)", active: true, bug: true },
                { dir: "L", label: "SYN+ACK, seq=300, ack=51", active: false, bug: true }
              ]
            }
          },
          {
            line: 7, skelLine: 3,
            title: "2. 真实三次握手如何防身？Client 回 RST 斩断半连接！",
            detail: "在标准三次握手下，Server 收到旧 SYN 只敢进 SYN_RCVD 等待第三次 ACK；Client 收到莫名其妙的 SYN+ACK(ack=51) 后立刻回传 RST 清理服务端资源！",
            vars: { ClientAction: "send RST", ServerResult: "释放半连接!" },
            telemetry: { alert: false, text: "✓ 三次握手 + Client RST 机制彻底避免失效 SYN 耗尽服务端连接槽！" },
            state: {
              leftState: "CLOSED", rightState: "CLOSED (安全释放)",
              msgs: [
                { dir: "R", label: "Stale SYN, seq=50", active: false },
                { dir: "L", label: "SYN+ACK, ack=51 (Server 仍在 SYN_RCVD)", active: false },
                { dir: "R", label: "RST, seq=51 (我没发过! 立刻关闭!)", active: true }
              ]
            }
          }
        ];
      }
      return [
        {
          line: 1, skelLine: 1,
          title: "1. Client → Server: SYN (seq=100)",
          detail: "Client 携带随机生成的初始序列号 ISN x=100 发出 SYN，自身状态跃迁为 SYN_SENT，测试客户端→服务端去程可达性。",
          vars: { Client: "SYN_SENT", seq: 100 },
          state: { leftState: "SYN_SENT", rightState: "LISTEN", msgs: [{ dir: "R", label: "SYN, seq=100", active: true }] }
        },
        {
          line: 2, skelLine: 2,
          title: "2. Server → Client: SYN+ACK (seq=300, ack=101)",
          detail: "Server 收到 SYN，确定“Client 能发、自己能收”，于是回应自己的 ISN y=300 并确认 ack=101，进入 SYN_RCVD。",
          vars: { Server: "SYN_RCVD", seq: 300, ack: 101 },
          state: { leftState: "SYN_SENT", rightState: "SYN_RCVD", msgs: [
            { dir: "R", label: "SYN, seq=100" },
            { dir: "L", label: "SYN+ACK, seq=300, ack=101", active: true }
          ] }
        },
        {
          line: 3, skelLine: 3,
          title: "3. Client → Server: ACK (ack=301) → 双方 ESTABLISHED",
          detail: "Client 收到 SYN+ACK，确认“自己发收通、Server 发收也通”，发出最后 ACK 后双方全双工信道就绪！",
          vars: { Client: "ESTABLISHED", Server: "ESTABLISHED" },
          telemetry: { alert: false, text: "✓ 双方初始序列号 ISN (x=100, y=300) 与全双工通道同步完毕！" },
          state: { leftState: "ESTABLISHED", rightState: "ESTABLISHED", msgs: [
            { dir: "R", label: "SYN, seq=100" },
            { dir: "L", label: "SYN+ACK, seq=300, ack=101" },
            { dir: "R", label: "ACK, seq=101, ack=301 (可顺带发数据)", active: true }
          ] }
        }
      ];
    }

    player.loadSteps(buildSteps("normal"));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 5-2: 四次挥手与 2MSL TIME_WAIT (tcp-conn/wave) — 7 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["tcp-conn/wave"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("👋 标准四次挥手 + 2MSL", "primary", function () {
          pl.loadSteps(buildSteps(false), true);
        }));
        bar.appendChild(makeBtn("💥 模拟 CLOSE_WAIT 句柄泄漏", "danger", function () {
          pl.loadSteps(buildSteps(true), true);
        }));
      },
      renderCanvas: function (st) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:12px;";
        wrap.appendChild(renderTimeline(st));
        return wrap;
      }
    });

    function buildSteps(leak) {
      var steps = [
        {
          line: 1, skelLine: 1,
          title: "1. 主动方发出 FIN (seq=u) → FIN_WAIT_1",
          detail: "Client 调用 close() 表示自己没有数据要发了，但此时仍可接收来自 Server 的未完数据。",
          vars: { Client: "FIN_WAIT_1", FIN: "seq=u" },
          state: { leftState: "FIN_WAIT_1", rightState: "ESTABLISHED", msgs: [{ dir: "R", label: "1. FIN, seq=u", active: true }] }
        },
        {
          line: 2, skelLine: 2,
          title: "2. 被动方回 ACK → 进入半关闭 CLOSE_WAIT",
          detail: "Server 内核立刻确认 ACK，但 Server 应用层可能还有响应没发完，所以不能马上一起发 FIN——这就是四次挥手而非三次的原因！",
          vars: { Client: "FIN_WAIT_2", Server: "CLOSE_WAIT" },
          state: { leftState: "FIN_WAIT_2", rightState: "CLOSE_WAIT", msgs: [
            { dir: "R", label: "1. FIN, seq=u" },
            { dir: "L", label: "2. ACK, ack=u+1 (Server 仍可发数据)", active: true }
          ] }
        }
      ];

      if (leak) {
        steps.push({
          line: 7, skelLine: 2, isBug: true,
          title: "3. 💥 代码忘记调 close(fd)：Server 永久卡死在 CLOSE_WAIT！",
          detail: "如果后端程序忘记关闭 HTTP Response 或连接池泄漏，Server 的 socket 永远停留在 CLOSE_WAIT 发不出第 3 个 FIN，最终撑爆文件描述符 ulimit！",
          vars: { Server: "CLOSE_WAIT (LEAKED!)", openFds: "1024/1024 FULL 💥" },
          telemetry: { alert: true, text: "💥 警告：检测到大量持久 CLOSE_WAIT！请检查服务端代码是否漏掉 socket.close()！" },
          state: { leftState: "FIN_WAIT_2 (卡死)", rightState: "CLOSE_WAIT 💥", rightBug: true, msgs: [
            { dir: "R", label: "1. FIN, seq=u" },
            { dir: "L", label: "2. ACK, ack=u+1" },
            { dir: "L", label: "⏳ 应用层忘记 close()，第 3 次 FIN 永远发不出来!", active: true, bug: true }
          ] }
        });
        return steps;
      }

      steps.push(
        {
          line: 4, skelLine: 2,
          title: "3. 被动方数据发完并 close()：发出 FIN (seq=w) → LAST_ACK",
          detail: "Server 处理完毕调用 close()，发出自己的 FIN，进入 LAST_ACK 等待主动方最终确认。",
          vars: { Server: "LAST_ACK", FIN: "seq=w" },
          state: { leftState: "FIN_WAIT_2", rightState: "LAST_ACK", msgs: [
            { dir: "R", label: "1. FIN, seq=u" },
            { dir: "L", label: "2. ACK, ack=u+1" },
            { dir: "L", label: "3. FIN, seq=w", active: true }
          ] }
        },
        {
          line: 5, skelLine: 3,
          title: "4. 主动方回末次 ACK → 静候 2MSL TIME_WAIT 后彻底关闭",
          detail: "主动方回 ACK 后必须等 2 个 MSL（报文最大生存时间）：① 万一这包 ACK 丢了还能重传帮 Server 离开 LAST_ACK；② 让旧连接游荡残包彻底消散，不污染新端口复用！",
          vars: { Client: "TIME_WAIT (2MSL)", Server: "CLOSED" },
          telemetry: { alert: false, text: "✓ 四次挥手圆满收官：TIME_WAIT 等完 2MSL 确保最后 ACK 送达且旧包死绝！" },
          state: { leftState: "TIME_WAIT (2MSL)", rightState: "CLOSED", msgs: [
            { dir: "R", label: "1. FIN, seq=u" },
            { dir: "L", label: "2. ACK, ack=u+1" },
            { dir: "L", label: "3. FIN, seq=w" },
            { dir: "R", label: "4. ACK, ack=w+1 (等 2MSL!)", active: true }
          ] }
        }
      );
      return steps;
    }

    player.loadSteps(buildSteps(false));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 6-1: 滑动窗口与 3 次冗余 ACK 快重传 (tcp-flow/sliding) — 7 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["tcp-flow/sliding"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("💥 模拟 Seq=2 丢包 + 快重传", "danger", function () {
          pl.loadSteps(buildSteps(true), true);
        }));
        bar.appendChild(makeBtn("🚀 无丢包满窗口丝滑滑动", "primary", function () {
          pl.loadSteps(buildSteps(false), true);
        }));
      },
      renderCanvas: function (st) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:12px;";

        var row = document.createElement("div");
        row.style.cssText = "display:grid;grid-template-columns:repeat(6,1fr);gap:8px;padding:14px;border-radius:12px;background:var(--bg-card);border:1.5px solid var(--border-strong);";
        (st.slots || []).forEach(function (s) {
          var bg = s.state === "acked" ? "rgba(132,204,22,0.22)"
                 : s.state === "lost" ? "rgba(244,63,94,0.18)"
                 : s.state === "inflight" ? "rgba(109,92,231,0.15)"
                 : s.state === "rtx" ? "rgba(245,158,11,0.22)"
                 : "#f8fafc";
          var brd = s.state === "acked" ? "#84cc16"
                  : s.state === "lost" ? "#f43f5e"
                  : s.state === "inflight" ? "#6d5ce7"
                  : s.state === "rtx" ? "#f59e0b"
                  : "#cbd5e1";
          var card = document.createElement("div");
          card.setAttribute("data-flip-id", "pkt-" + s.seq);
          card.setAttribute("data-ghost-label", "Seq " + s.seq);
          card.style.cssText = "padding:10px 6px;border-radius:10px;text-align:center;border:1.5px solid " + brd + ";background:" + bg + ";font-family:var(--font-mono);";
          card.innerHTML =
            '<div style="font-size:12px;font-weight:800;color:#0f172a;">Seq=' + s.seq + '</div>' +
            '<div style="font-size:10px;margin-top:4px;color:#475569;font-weight:700;">' + s.lbl + '</div>';
          row.appendChild(card);
        });
        wrap.appendChild(row);

        var info = document.createElement("div");
        info.style.cssText = "padding:10px 14px;border-radius:10px;background:#0f172a;color:#e2e8f0;font-family:var(--font-mono);font-size:12px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;";
        info.innerHTML =
          '<span><strong>Window 范围:</strong> <span style="color:#bef264;">[' + st.winRange + ']</span></span>' +
          '<span><strong>DupACK 计数器:</strong> <span style="color:' + (st.dup >= 3 ? "#fb7185" : "#38bdf8") + ';">' + st.dup + ' / 3</span></span>' +
          '<span><strong>当前回传 ACK:</strong> <span style="color:#facc15;">' + st.ackTxt + '</span></span>';
        wrap.appendChild(info);
        return wrap;
      }
    });

    function buildSteps(dropSeq2) {
      if (!dropSeq2) {
        return [
          {
            line: 2, skelLine: 1,
            title: "1. 流水线连发窗口 [1, 2, 3, 4]",
            detail: "发送端不用每发一包干等一包 ACK，直接把当前滑动窗口内的多个分组连续推上链路。",
            vars: { window: "[1..4]", inFlight: 4 },
            state: {
              winRange: "1..4", dup: 0, ackTxt: "等待中",
              slots: [
                { seq: 1, state: "inflight", lbl: "在途" },
                { seq: 2, state: "inflight", lbl: "在途" },
                { seq: 3, state: "inflight", lbl: "在途" },
                { seq: 4, state: "inflight", lbl: "在途" },
                { seq: 5, state: "ready", lbl: "待发" },
                { seq: 6, state: "ready", lbl: "待发" }
              ]
            }
          },
          {
            line: 4, skelLine: 1,
            title: "2. 全部按序抵达，接收方累计 ACK=5，窗口丝滑右移！",
            detail: "1..4 全部正常到达，接收方只需回传累计确认 ack=5，滑动窗口右移释放 Seq 5, 6 额度！",
            vars: { ack: 5, newWindow: "[5..6]" },
            telemetry: { alert: false, text: "✓ 累计确认让滑动窗口向右推进一步，吞吐率瞬间跑满带宽延迟积！" },
            state: {
              winRange: "5..6", dup: 0, ackTxt: "ACK=5 (按序)",
              slots: [
                { seq: 1, state: "acked", lbl: "已确认" },
                { seq: 2, state: "acked", lbl: "已确认" },
                { seq: 3, state: "acked", lbl: "已确认" },
                { seq: 4, state: "acked", lbl: "已确认" },
                { seq: 5, state: "inflight", lbl: "新发送" },
                { seq: 6, state: "inflight", lbl: "新发送" }
              ]
            }
          }
        ];
      }
      return [
        {
          line: 3, skelLine: 2, isBug: true,
          title: "1. 💥 Seq=1 抵达，但 Seq=2 在路由器拥塞中被丢弃！",
          detail: "发送端一口气发出 1..5，其中 Seq=1 顺利到达 (ACK=2)，而 Seq=2 途中坠毁。",
          vars: { lost: "Seq=2 💥", seq1: "ACK=2" },
          state: {
            winRange: "2..5", dup: 0, ackTxt: "ACK=2 (期待2)",
            slots: [
              { seq: 1, state: "acked", lbl: "已确认" },
              { seq: 2, state: "lost", lbl: "💥 丢失" },
              { seq: 3, state: "inflight", lbl: "在途" },
              { seq: 4, state: "inflight", lbl: "在途" },
              { seq: 5, state: "inflight", lbl: "在途" },
              { seq: 6, state: "ready", lbl: "冻结" }
            ]
          }
        },
        {
          line: 6, skelLine: 2,
          title: "2. Seq=3, 4, 5 乱序到达 → 连发 3 次冗余 ACK=2！",
          detail: "由于 2 号空缺，接收方虽然暂存了 3、4、5，但累计确认号只能一连串回发 ack=2（DupACK #1, #2, #3）来向发送方疯狂暗示：2 丢了！",
          vars: { dupACK_count: 3, ackVal: 2 },
          state: {
            winRange: "2..5 (卡住)", dup: 3, ackTxt: "3× DupACK=2!",
            slots: [
              { seq: 1, state: "acked", lbl: "已确认" },
              { seq: 2, state: "lost", lbl: "缺口!" },
              { seq: 3, state: "inflight", lbl: "乱序暂存" },
              { seq: 4, state: "inflight", lbl: "乱序暂存" },
              { seq: 5, state: "inflight", lbl: "乱序暂存" },
              { seq: 6, state: "ready", lbl: "冻结" }
            ]
          }
        },
        {
          line: 7, skelLine: 3,
          title: "3. 集齐 3 个 DupACK → 触发快重传 (Fast Retransmit) Seq=2！",
          detail: "发送端不用死等几百毫秒的 RTO 超时，当场立即重传 Seq=2；一旦 2 补齐，接收方直接一发累计 ACK=6 抹平缺口！",
          vars: { action: "Fast Retransmit(2)", nextACK: 6 },
          telemetry: { alert: false, text: "✓ Fast Retransmit 在 RTO 到期前毫秒级补发 Seq=2 并推动窗口右移！" },
          state: {
            winRange: "6.. (已打通!)", dup: 3, ackTxt: "补发 Seq=2 → ACK=6",
            slots: [
              { seq: 1, state: "acked", lbl: "已确认" },
              { seq: 2, state: "rtx", lbl: "⚡ 快重传成功" },
              { seq: 3, state: "acked", lbl: "并入已确认" },
              { seq: 4, state: "acked", lbl: "并入已确认" },
              { seq: 5, state: "acked", lbl: "并入已确认" },
              { seq: 6, state: "inflight", lbl: "恢复滑动" }
            ]
          }
        }
      ];
    }

    player.loadSteps(buildSteps(true));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 6-2: 慢启动、拥塞避免与快恢复曲线 (tcp-flow/congestion) — 6 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["tcp-flow/congestion"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("⚡ 3x DupACK 快恢复 (Reno)", "primary", function () {
          pl.loadSteps(buildSteps("reno"), true);
        }));
        bar.appendChild(makeBtn("💥 RTO 超时重度拥塞退避", "danger", function () {
          pl.loadSteps(buildSteps("rto"), true);
        }));
      },
      renderCanvas: function (st) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:12px;";

        var svg = SVG.el("svg", { viewBox: "0 0 700 200", class: "mem-svg", style: "width:100%;height:200px;" });
        // Axes
        svg.appendChild(SVG.el("line", { x1: 50, y1: 170, x2: 670, y2: 170, stroke: "#94a3b8", "stroke-width": "2" }));
        svg.appendChild(SVG.el("line", { x1: 50, y1: 20, x2: 50, y2: 170, stroke: "#94a3b8", "stroke-width": "2" }));
        svg.appendChild(SVG.el("text", { x: 640, y: 188, "font-size": "10", fill: "#64748b", "font-family": "var(--font-mono)" }, "RTT 轮次"));
        svg.appendChild(SVG.el("text", { x: 18, y: 24, "font-size": "10", fill: "#64748b", "font-family": "var(--font-mono)" }, "cwnd"));

        // ssthresh dashed line
        var ssY = 170 - (st.ssthresh / 24) * 140;
        svg.appendChild(SVG.el("line", { x1: 50, y1: ssY, x2: 670, y2: ssY, stroke: "#f59e0b", "stroke-width": "1.6", "stroke-dasharray": "6 4" }));
        svg.appendChild(SVG.el("text", { x: 56, y: ssY - 5, "font-size": "10", "font-family": "var(--font-mono)", fill: "#d97706", "font-weight": "700" },
          "ssthresh = " + st.ssthresh));

        var pts = st.points || [];
        if (pts.length > 1) {
          var d = pts.map(function (p, i) {
            var x = 60 + i * 54;
            var y = 170 - (p.v / 24) * 140;
            return (i === 0 ? "M" : "L") + x + "," + y;
          }).join(" ");
          svg.appendChild(SVG.el("path", { d: d, fill: "none", stroke: "#6d5ce7", "stroke-width": "3" }));
        }

        pts.forEach(function (p, i) {
          var x = 60 + i * 54;
          var y = 170 - (p.v / 24) * 140;
          svg.appendChild(SVG.el("circle", {
            cx: x, cy: y, r: p.drop ? "6" : "4.5",
            fill: p.drop ? "#f43f5e" : "#84cc16", stroke: "#0f172a", "stroke-width": "1.4"
          }));
          svg.appendChild(SVG.el("text", {
            x: x, y: y - 9, "text-anchor": "middle", "font-size": "10", "font-family": "var(--font-mono)", "font-weight": "700",
            fill: p.drop ? "#be123c" : "#0f172a"
          }, String(p.v)));
        });

        wrap.appendChild(svg);
        return wrap;
      }
    });

    function buildSteps(mode) {
      var base = [
        {
          line: 1, skelLine: 1,
          title: "1. Slow Start 慢启动阶段 (1 → 2 → 4 → 8 → 16)",
          detail: "在未达到 ssthresh=16 前，每收到一个确认 cwnd 就翻倍指数爬坡，迅速探测出链路可用带宽下限。",
          vars: { phase: "Slow Start", cwnd: "1→16", ssthresh: 16 },
          state: { ssthresh: 16, points: [{ v: 1 }, { v: 2 }, { v: 4 }, { v: 8 }, { v: 16 }] }
        },
        {
          line: 2, skelLine: 2,
          title: "2. 跨过 ssthresh=16：转入 Congestion Avoidance 线性加性增",
          detail: "为了避免把路由器队列一口气冲爆，过了 16 以后改为每 RTT 仅温和 +1 (16 → 17 → 18 → 19 → 20)。",
          vars: { phase: "Congestion Avoidance", cwnd: 20, ssthresh: 16 },
          state: { ssthresh: 16, points: [{ v: 1 }, { v: 2 }, { v: 4 }, { v: 8 }, { v: 16 }, { v: 17 }, { v: 18 }, { v: 19 }, { v: 20 }] }
        }
      ];

      if (mode === "rto") {
        base.push({
          line: 6, skelLine: 4, isBug: true,
          title: "3. 💥 cwnd=20 发生 RTO 超时：ssthresh=10，cwnd 断崖打回 1！",
          detail: "等不到任何后续 DupACK 直接 RTO 超时，说明网路极度拥堵！TCP 立刻把 ssthresh 设为 20/2=10，把 cwnd 打回 1 重新从慢启动爬坡。",
          vars: { event: "RTO Timeout 💥", ssthresh: 10, cwnd: "20 → 1" },
          telemetry: { alert: true, text: "💥 RTO 超时触发最严厉退避：cwnd 归 1 重走慢启动！" },
          state: { ssthresh: 10, points: [{ v: 1 }, { v: 2 }, { v: 4 }, { v: 8 }, { v: 16 }, { v: 17 }, { v: 18 }, { v: 19 }, { v: 20, drop: true }, { v: 1 }, { v: 2 }, { v: 4 }] }
        });
      } else {
        base.push({
          line: 4, skelLine: 3,
          title: "3. 收到 3 个 DupACK：Reno 快恢复 ssthresh=10，cwnd 从 10 附近线性推进",
          detail: "只发生个别包丢失（仍有后续乱序包回来），TCP 不归 1，而是温和折半到 ssthresh=10 后继续线性探测 (10 → 11 → 12)。",
          vars: { event: "3× DupACK", ssthresh: 10, cwnd: "20 → 10" },
          telemetry: { alert: false, text: "✓ Fast Recovery 保留了一半吞吐速率，形成经典“锯齿形”AIMD 稳态波动！" },
          state: { ssthresh: 10, points: [{ v: 1 }, { v: 2 }, { v: 4 }, { v: 8 }, { v: 16 }, { v: 17 }, { v: 18 }, { v: 19 }, { v: 20, drop: true }, { v: 10 }, { v: 11 }, { v: 12 }] }
        });
      }
      return base;
    }

    player.loadSteps(buildSteps("reno"));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 7-1: DNS 递归与迭代解析链路 (http-dns/dns) — 9 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["http-dns/dns"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("🌲 完整 Root → TLD → Auth 迭代链路", "primary", function () {
          pl.loadSteps(buildSteps(), true);
        }));
      },
      renderCanvas: function (st) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:12px;";

        var svg = SVG.el("svg", { viewBox: "0 0 720 200", class: "mem-svg", style: "width:100%;height:200px;" });
        svg.appendChild(SVG.defs());

        var nodes = {
          pc:   { x: 95,  y: 125, t: "Client PC", s: "递归发起者" },
          ldns: { x: 280, y: 125, t: "Local DNS", s: "ISP 递归解析器" },
          root: { x: 545, y: 38,  t: "Root Server (.)", s: "13组根域" },
          tld:  { x: 545, y: 102, t: "TLD Server (.com)", s: "顶级域" },
          auth: { x: 545, y: 166, t: "Auth (example.com)", s: "权威A记录" }
        };

        var links = [
          { from: "pc", to: "ldns", lbl: "1. 递归查询", k: "pc-ldns" },
          { from: "ldns", to: "root", lbl: "2. 迭代问 .", k: "ldns-root" },
          { from: "ldns", to: "tld",  lbl: "3. 迭代问 .com", k: "ldns-tld" },
          { from: "ldns", to: "auth", lbl: "4. 拿权威 A 记录", k: "ldns-auth" }
        ];

        links.forEach(function (lk) {
          var a = nodes[lk.from], b = nodes[lk.to];
          var act = st.link === lk.k;
          svg.appendChild(SVG.el("line", {
            x1: a.x, y1: a.y, x2: b.x, y2: b.y,
            stroke: act ? "#6d5ce7" : "#cbd5e1", "stroke-width": act ? "3" : "1.8",
            class: act ? "svg-flow-edge" : "", "marker-end": act ? "url(#arr-lav)" : "url(#arr-muted)"
          }));
        });

        Object.keys(nodes).forEach(function (k) {
          var n = nodes[k];
          var act = st.node === k;
          svg.appendChild(SVG.el("rect", {
            x: n.x - 78, y: n.y - 23, width: 156, height: 46, rx: 10,
            fill: act ? "rgba(190,242,100,0.28)" : "#fff",
            stroke: act ? "#84cc16" : "#cbd5e1", "stroke-width": act ? "2.5" : "1.5"
          }));
          svg.appendChild(SVG.el("text", { x: n.x, y: n.y - 3, "text-anchor": "middle", "font-size": "11.5", "font-weight": "700", fill: "#0f172a" }, n.t));
          svg.appendChild(SVG.el("text", { x: n.x, y: n.y + 13, "text-anchor": "middle", "font-size": "9.5", "font-family": "var(--font-mono)", fill: "#64748b" }, n.s));
        });
        wrap.appendChild(svg);

        var bar = document.createElement("div");
        bar.style.cssText = "padding:10px 14px;border-radius:10px;background:var(--bg-card);border:1.5px solid var(--border-strong);font-family:var(--font-mono);font-size:12px;";
        bar.innerHTML = '<strong>DNS 应答线索:</strong> <span style="color:var(--lavender);">' + st.reply + '</span>';
        wrap.appendChild(bar);
        return wrap;
      }
    });

    function buildSteps() {
      return [
        {
          line: 3, skelLine: 1,
          title: "1. 本地缓存未命中 → Client 向 Local DNS 发【递归查询】",
          detail: "客户端偷懒只发出一个请求：请务必帮我把 api.example.com 的最终 IP 查回来交给我！",
          vars: { mode: "Recursive", domain: "api.example.com" },
          state: { node: "ldns", link: "pc-ldns", reply: "Local DNS 接管跑腿任务..." }
        },
        {
          line: 5, skelLine: 2,
          title: "2. Local DNS 迭代询问 Root Server (.)",
          detail: "根服务器不存具体站点 IP，但只靠指路（Referral）：.com 的顶级域服务器 IP 请去问它！",
          vars: { query: "Root (.)", referral: ".com TLD NS" },
          state: { node: "root", link: "ldns-root", reply: "Root 返回 Referral: .com TLD 地址" }
        },
        {
          line: 6, skelLine: 2,
          title: "3. Local DNS 迭代询问 .com TLD 服务器",
          detail: ".com 服务器也不存 api 子域记录，但它知道管理 example.com 的权威服务器在哪。",
          vars: { query: ".com TLD", referral: "ns1.example.com" },
          state: { node: "tld", link: "ldns-tld", reply: "TLD 返回 Referral: example.com 权威 NS" }
        },
        {
          line: 8, skelLine: 2,
          title: "4. 询问 Auth 权威服务器拿到 A 记录并写入 TTL 缓存",
          detail: "权威服务器查出 api.example.com → 93.184.216.34 (TTL=300s)！Local DNS 缓存后递还给 PC。",
          vars: { A_Record: "93.184.216.34", TTL: "300s" },
          telemetry: { alert: false, text: "✓ 递归跑腿 + 迭代指路 + TTL 缓存让全球百亿设备共享树形域名系统！" },
          state: { node: "auth", link: "ldns-auth", reply: "A Record: 93.184.216.34 (TTL=300s) 返回 Client!" }
        }
      ];
    }

    player.loadSteps(buildSteps());
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 7-2: HTTP/1.1 vs HTTP/2 vs HTTP/3 QUIC (http-dns/http-evo) — 6 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["http-dns/http-evo"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("🐢 HTTP/1.1 串行阻塞", "", function () { pl.loadSteps(buildSteps("h1"), true); }));
        bar.appendChild(makeBtn("💥 HTTP/2 TCP 队头阻塞", "danger", function () { pl.loadSteps(buildSteps("h2"), true); }));
        bar.appendChild(makeBtn("⚡ HTTP/3 QUIC 独立流免疫", "primary", function () { pl.loadSteps(buildSteps("h3"), true); }));
      },
      renderCanvas: function (st) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:10px;";

        (st.lanes || []).forEach(function (ln) {
          var row = document.createElement("div");
          row.style.cssText = "display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;background:var(--bg-card);border:1.5px solid var(--border-strong);font-family:var(--font-mono);font-size:12px;";
          var lbl = document.createElement("span");
          lbl.style.cssText = "width:110px;font-weight:800;color:#0f172a;";
          lbl.textContent = ln.name;
          row.appendChild(lbl);

          var bar = document.createElement("div");
          bar.style.cssText = "flex:1;display:flex;gap:6px;";
          ln.chunks.forEach(function (c) {
            var ch = document.createElement("span");
            ch.style.cssText = "padding:4px 10px;border-radius:7px;font-weight:700;font-size:11px;background:" +
              (c.st === "ok" ? "rgba(132,204,22,0.25)" : (c.st === "lost" ? "rgba(244,63,94,0.2)" : "rgba(245,158,11,0.2)")) + ";" +
              "color:" + (c.st === "ok" ? "#3f6212" : (c.st === "lost" ? "#be123c" : "#92400e")) + ";";
            ch.textContent = c.txt;
            bar.appendChild(ch);
          });
          row.appendChild(bar);
          wrap.appendChild(row);
        });

        var note = document.createElement("div");
        note.style.cssText = "padding:10px 14px;border-radius:10px;background:#0f172a;color:#bef264;font-family:var(--font-mono);font-size:12px;";
        note.textContent = st.summary;
        wrap.appendChild(note);
        return wrap;
      }
    });

    function buildSteps(ver) {
      if (ver === "h1") {
        return [{
          line: 2, skelLine: 1,
          title: "HTTP/1.1：同一条 TCP 上请求 A 未完，B 死等（应用层队头阻塞）",
          detail: "浏览器被迫同时对同域名开 6 条 TCP 连接以换取并发，浪费大量三次握手与慢启动开销。",
          vars: { protocol: "HTTP/1.1", tcpConns: 6 },
          telemetry: { alert: true, text: "🐢 应用层队头阻塞：大文件 A 堵住同连接后面的小接口 B！" },
          state: {
            summary: "HTTP/1.1 单连接串行模型 · 浏览器不得已靠 6 并发连接硬凑",
            lanes: [
              { name: "Stream A", chunks: [{ txt: "HTML Chunk1", st: "ok" }, { txt: "HTML Chunk2 (慢响应)", st: "wait" }] },
              { name: "Stream B", chunks: [{ txt: "⏳ 被 A 堵在队头干等", st: "wait" }] }
            ]
          }
        }];
      }
      if (ver === "h2") {
        return [{
          line: 5, skelLine: 2, isBug: true,
          title: "💥 HTTP/2 丢一个 TCP 包 → 所有并发流连坐卡死 (TCP HoL)",
          detail: "HTTP/2 在单条 TCP 里交错复用 Stream 1, 3, 5；但 Stream 1 丢了一个 TCP 分组，内核按字节流强序保底直接冻结 3 与 5！",
          vars: { protocol: "HTTP/2", tcpHoL: "ALL_STALLED 💥" },
          telemetry: { alert: true, text: "💥 弱网 2% 丢包下，HTTP/2 单连接反而全流连坐卡顿！" },
          state: {
            summary: "HTTP/2 Over TCP · Stream 1 丢包导致内核冻结整条连接，连累 Stream 3/5！",
            lanes: [
              { name: "Stream 1", chunks: [{ txt: "Frame#1 ✓", st: "ok" }, { txt: "💥 Frame#2 丢失", st: "lost" }] },
              { name: "Stream 3", chunks: [{ txt: "已到网卡但被内核阻塞!", st: "wait" }] },
              { name: "Stream 5", chunks: [{ txt: "已到网卡但被内核阻塞!", st: "wait" }] }
            ]
          }
        }];
      }
      return [{
        line: 6, skelLine: 3,
        title: "⚡ HTTP/3 (QUIC over UDP)：Stream 1 丢包，Stream 3/5 丝毫不卡！",
        detail: "QUIC 在用户态基于 UDP 给每条 Stream 做独立序号与交付队列。1 号流丢包等待重传时，3 号和 5 号流照样毫秒级递送给浏览器渲染！",
        vars: { protocol: "HTTP/3 (QUIC)", tcpHoL: "ELIMINATED ✓" },
        telemetry: { alert: false, text: "✓ QUIC 彻底消灭传输层队头阻塞，且合并握手实现 1-RTT/0-RTT！" },
        state: {
          summary: "HTTP/3 Over QUIC(UDP) · 流间完全隔离独立，丢包互不连坐！",
          lanes: [
            { name: "Stream 1", chunks: [{ txt: "Frame#1 ✓", st: "ok" }, { txt: "仅重传此流", st: "lost" }] },
            { name: "Stream 3", chunks: [{ txt: "✓ 直接上交渲染!", st: "ok" }] },
            { name: "Stream 5", chunks: [{ txt: "✓ 直接上交渲染!", st: "ok" }] }
          ]
        }
      }];
    }

    player.loadSteps(buildSteps("h3"));
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 8-1: TLS 1.3 1-RTT 密钥协商 (tls-sec/handshake) — 5 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["tls-sec/handshake"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("🔐 重新演示 TLS 1.3 1-RTT 握手", "primary", function () {
          pl.loadSteps(buildSteps(), true);
        }));
      },
      renderCanvas: function (st) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:12px;";
        wrap.appendChild(renderTimeline(st));
        var box = document.createElement("div");
        box.style.cssText = "padding:10px 14px;border-radius:10px;background:#0f172a;color:#bef264;font-family:var(--font-mono);font-size:12px;";
        box.textContent = "密钥推导态: " + st.secretNote;
        wrap.appendChild(box);
        return wrap;
      }
    });

    function buildSteps() {
      return [
        {
          line: 1, skelLine: 1,
          title: "1. ClientHello 预附 ECDHE 公钥份额 KeyShare (aG)",
          detail: "客户端把支持的密码套件与自己临时生成的椭圆曲线公钥 aG 打包在首包发出，省去 TLS 1.2 的 1 轮猜曲线往返。",
          vars: { msg: "ClientHello", keyShare: "aG" },
          state: { leftState: "WAIT_SH", rightState: "LISTEN", secretNote: "Client 持有临时私钥 a", msgs: [
            { dir: "R", label: "ClientHello + KeyShare(aG)", active: true }
          ] }
        },
        {
          line: 3, skelLine: 2,
          title: "2. Server 回复 ServerHello(bG) + 加密证书 + CertVerify，双方立即算出主密钥！",
          detail: "Server 生成临时私钥 b，发回公钥 bG 与 CA 签名证书；双方各自计算 a*(bG) == b*(aG)，仅 1 RTT 就算出共享会话密钥！",
          vars: { serverShare: "bG", sharedSecret: "abG (双方一致)" },
          state: { leftState: "CONNECTED", rightState: "HANDSHAKE_OK", secretNote: "共享对称会话密钥 AES_GCM 已生成!", msgs: [
            { dir: "R", label: "ClientHello + KeyShare(aG)" },
            { dir: "L", label: "ServerHello(bG) + {Cert, CertVerify, Finished}", active: true }
          ] }
        },
        {
          line: 4, skelLine: 3,
          title: "3. 紧接着发送 Encrypted HTTP GET，且具备前向安全！",
          detail: "1 RTT 刚结束就开发加密 HTTP 请求；会话结束销毁临时私钥 a、b，即便未来服务端长期证书私钥泄漏也解密不了今天的历史抓包。",
          vars: { rtt: "1 RTT", pfs: "Forward Secrecy ✓" },
          telemetry: { alert: false, text: "✓ TLS 1.3 通过预发 KeyShare 实现极速 1-RTT 且强制保证前向安全性！" },
          state: { leftState: "ENCRYPTED", rightState: "ENCRYPTED", secretNote: "AES-128-GCM 密文隧道已全速运行 (用完销毁 a, b)", msgs: [
            { dir: "R", label: "ClientHello + KeyShare(aG)" },
            { dir: "L", label: "ServerHello(bG) + {Cert, CertVerify, Finished}" },
            { dir: "R", label: "{Finished} + AES_GCM(\"GET /api\")", active: true }
          ] }
        }
      ];
    }

    player.loadSteps(buildSteps());
    return player;
  };

  /* ═══════════════════════════════════════════════════════════════
     LAB 8-2: 数字签名与中间人伪造拦截 (tls-sec/mitm) — 7 lines
     ═══════════════════════════════════════════════════════════════ */
  DSL.LABS["tls-sec/mitm"] = function (mount, sublab) {
    var player = new DSL.Player({
      sublab: sublab,
      mount: mount,
      setupToolbar: function (bar, pl) {
        bar.appendChild(makeBtn("🛡️ 模拟拦截中间人伪造证书", "danger", function () {
          pl.loadSteps(buildSteps(true), true);
        }));
        bar.appendChild(makeBtn("✓ 合法 CA 证书验签放行", "primary", function () {
          pl.loadSteps(buildSteps(false), true);
        }));
      },
      renderCanvas: function (st) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "width:100%;max-width:740px;display:flex;flex-direction:column;gap:12px;";

        var cards = document.createElement("div");
        cards.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:12px;";
        cards.innerHTML =
          '<div style="padding:12px;border-radius:11px;background:var(--bg-card);border:1.5px solid var(--border-strong);font-family:var(--font-mono);font-size:11.5px;">' +
            '<div style="font-weight:800;margin-bottom:6px;">📜 收到证书 SHA-256 摘要</div>' +
            '<div style="color:var(--lavender);">' + st.actualDigest + '</div>' +
          '</div>' +
          '<div style="padding:12px;border-radius:11px;background:var(--bg-card);border:1.5px solid ' + (st.mismatch ? "#f43f5e" : "#84cc16") + ';font-family:var(--font-mono);font-size:11.5px;">' +
            '<div style="font-weight:800;margin-bottom:6px;">🔑 可信 CA 公钥解签还原</div>' +
            '<div style="color:' + (st.mismatch ? "#be123c" : "#3f6212") + ';">' + st.caExpected + '</div>' +
          '</div>';
        wrap.appendChild(cards);

        var res = document.createElement("div");
        res.style.cssText = "padding:12px 14px;border-radius:10px;font-family:var(--font-mono);font-size:12px;font-weight:700;background:" +
          (st.mismatch ? "rgba(244,63,94,0.14)" : "rgba(190,242,100,0.25)") + ";color:" + (st.mismatch ? "#be123c" : "#3f6212") + ";border:1.5px solid " + (st.mismatch ? "#f43f5e" : "#84cc16") + ";";
        res.textContent = st.verdict;
        wrap.appendChild(res);
        return wrap;
      }
    });

    function buildSteps(isMitm) {
      if (!isMitm) {
        return [
          {
            line: 3, skelLine: 1,
            title: "1. 提取真证书正文计算 SHA-256 摘要",
            detail: "客户端把 bank.com 证书里的域名和公钥等主体字段哈希得出摘要 0xA94F...",
            vars: { domain: "bank.com", digest: "0xA94F88C1" },
            state: { actualDigest: "0xA94F88C1", caExpected: "等待 CA 公钥验签...", mismatch: false, verdict: "正在校验证书链..." }
          },
          {
            line: 4, skelLine: 2,
            title: "2. 可信 Root CA 公钥解签完全一致 → 放行加密通信！",
            detail: "用系统内置 CA 公钥解密签名恰好还原出 0xA94F88C1，且域名匹配 bank.com，建立安全 HTTPS 会话。",
            vars: { verify: "MATCH ✓", status: "SECURE" },
            telemetry: { alert: false, text: "✓ CA 数字签名验签通过：公钥确系 bank.com 官方所有！" },
            state: { actualDigest: "0xA94F88C1", caExpected: "0xA94F88C1 (CA 签名匹配 ✓)", mismatch: false, verdict: "✓ 验证通过：安全访问 https://bank.com" }
          }
        ];
      }
      return [
        {
          line: 2, skelLine: 1, isBug: true,
          title: "1. 💥 中间人 Mallory 掉包发送自签假证书",
          detail: "Mallory 拦下请求，企图用自己的公钥 M_pub 冒充 bank.com 骗取银行密码；但它没有权威 CA 的私钥。",
          vars: { attacker: "Mallory", fakeSubj: "bank.com", signer: "M_priv (非可信CA)" },
          state: { actualDigest: "0xDEAD9910 (含假公钥 M_pub)", caExpected: "待验签...", mismatch: true, verdict: "⚠️ 收到证书，开始验签..." }
        },
        {
          line: 6, skelLine: 3, isBug: true,
          title: "2. 💥 CA 信任链验签失败，当场熔断警告 ERR_CERT_AUTHORITY_INVALID！",
          detail: "浏览器使用系统可信 CA 公钥解签失败（或发现签发者不在系统根证书库），强行终止连接，中间人无计可施！",
          vars: { error: "NET::ERR_CERT_AUTHORITY_INVALID 💥", aborted: true },
          telemetry: { alert: true, text: "💥 成功拦截假冒证书中间人攻击！浏览器拒绝建立连接！" },
          state: { actualDigest: "0xDEAD9910 (假证书摘要)", caExpected: "ERROR / 不可信签发者 💥", mismatch: true, verdict: "💥 强行熔断：NET::ERR_CERT_AUTHORITY_INVALID (中间人伪造失败)" }
        }
      ];
    }

    player.loadSteps(buildSteps(true));
    return player;
  };
})(window.DSL);
