/* ═══════════════════════════════════════════════════════════════
   Computer Networks Interactive Lab — Curriculum Metadata (8 Ch / 16 Sublabs)
   ═══════════════════════════════════════════════════════════════ */
(function (DSL) {
  "use strict";

  DSL.MODULES = [
    { id: "net-a", title: "模块 A · 体系结构、链路层与网络层路由" },
    { id: "net-b", title: "模块 B · 传输层核心、应用层与网络安全" }
  ];

  DSL.CHAPTERS = [
    /* ══════════════ 01 ══════════════ */
    {
      id: "osi-stack",
      num: "01",
      moduleId: "net-a",
      title: "分层模型与数据封装",
      motto: "从 HTTP 明文到光电脉冲，每一层只替上一层加穿一件外衣。",
      emblem: "L7→L1",
      sublabs: [
        {
          id: "encap",
          title: "L7→L2 逐层封装与解封装",
          stageTitle: "协议栈流水线 · PDU 逐层加头/剥头透视",
          badgeType: "wire",
          funcName: "encapsulate_and_deliver()",
          fileName: "net_stack.rfc",
          code: [
            "HTTP_Payload data = \"GET /api/user HTTP/1.1\";  // L7 应用层报文",
            "TCP_Segment  seg  = add_tcp_hdr(data, src=54321, dst=443);",
            "IP_Packet    pkt  = add_ip_hdr(seg, src=10.0.0.2, dst=93.184.216.34);",
            "Eth_Frame    frm  = add_mac_hdr(pkt, smac=\"AA:01\", dmac=\"FF:GW\") + FCS;",
            "Wire_Bits    bits = phy_encode(frm);            // L1 物理层比特流发送",
            "recv_frm  = verify_fcs_and_strip_mac(bits);     // 宿主机自底向上剥壳",
            "recv_pkt  = check_ip_dst_and_strip_ip(recv_frm);",
            "app_data  = tcp_reassemble_and_deliver(recv_pkt, port=443);"
          ],
          skeletonCode: [
            "HTTP_Payload data = \"GET /api/user HTTP/1.1\";",
            "// TODO 1: L4 封装 TCP 头 (源/目的端口, 序列号)",
            "// TODO 2: L3 封装 IP 头 (源/目的 IP, TTL=64)",
            "// TODO 3: L2 封装以太网帧头 + 尾部 4B FCS 校验",
            "// TODO 4: L1 物理层调制发射 & 对端逐层解封装"
          ],
          quiz: {
            q: "在 TCP/IP 五层模型中，发送端数据链路层（以太网帧）在发送前除了在头部添加源/目的 MAC 地址外，通常还会在尾部追加什么用于检错？",
            options: [
              "TTL 生存时间字段",
              "4 字节 FCS（帧校验序列 / CRC-32）",
              "TCP 滑动窗口通告值",
              "DNS 资源记录签名"
            ],
            answer: 1,
            rightFeedback: "正确！链路层尾部追加 4B FCS（CRC-32），接收端网卡硬件若校验不通过会直接静默丢弃损坏帧，不浪费上层 CPU。",
            wrongFeedback: "再想想：TTL 在 L3 IP 头，窗口在 L4 TCP 头；L2 帧尾部特有的是 4 字节 FCS（CRC 校验）。"
          },
          practice: [
            "为什么路由器转发时只拆到 L3 IP 层并改写 MAC，而不去动 L4 TCP 头和 L7 数据？",
            "以太网 MTU 1500B 指的是 L3 IP 包总长上限还是含 L2 帧头的总长？",
            "开启大帧（Jumbo Frame 9000B）对高速数据中心吞吐有什么收益？"
          ]
        },
        {
          id: "url",
          title: "输入 URL 到页面渲染全景",
          stageTitle: "全网接力赛 · DNS → TCP/TLS → HTTP → DOM 渲染",
          badgeType: "wire",
          funcName: "navigate_url_lifecycle()",
          fileName: "browser_net.rfc",
          code: [
            "ip   = dns_resolve(\"https://lab.dev\", cache_first=true);",
            "sock = tcp_three_way_handshake(ip, port=443);",
            "tls  = tls13_handshake_1rtt(sock, sni=\"lab.dev\");",
            "send_http_get(tls, \"GET /index.html HTTP/2\");",
            "resp = server_route_and_respond(200, \"text/html\");",
            "dom  = parse_html_css_js_and_paint(resp.body);"
          ],
          skeletonCode: [
            "// TODO 1: DNS 解析域名拿到服务器 IP",
            "// TODO 2: TCP 三次握手建立可靠字节流通道",
            "// TODO 3: TLS 1.3 协商对称会话密钥",
            "// TODO 4: 发送 HTTP 请求 -> 接收 200 OK -> 渲染像素"
          ],
          quiz: {
            q: "当浏览器输入一个从未访问过的 HTTPS 域名并按下回车时，在真正发出 HTTP GET 请求报文之前，必须按顺序完成哪三个网络阶段？",
            options: [
              "ARP 泛洪 → HTTP Redirect → DNS 查询",
              "DNS 解析 → TCP 三次握手 → TLS 安全握手",
              "TLS 握手 → DNS 解析 → TCP 四次挥手",
              "BGP 选路 → DHCP 续租 → ICMP Echo"
            ],
            answer: 1,
            rightFeedback: "完全正确！先通过 DNS 知道去哪（IP），再通过 TCP 握手建连接（端口），最后通过 TLS 握手建立加密隧道，之后才能发送安全的 HTTP GET。",
            wrongFeedback: "思考先后依赖：不知道 IP 无法 TCP 握手，没有 TCP 可靠信道也无法完成标准 TLS 握手。顺序是 DNS → TCP → TLS。"
          },
          practice: [
            "对比首次访问与命中 HSTS + DNS 缓存 + HTTP Keep-Alive 复用时的 RTT 差异。",
            "如果页面引用了不同域名的 CDN 静态资源，浏览器会额外触发什么连接开销？",
            "HTTP/3 (QUIC) 如何把 TCP 握手与 TLS 1.3 握手合并以减少首包延迟？"
          ]
        }
      ]
    },

    /* ══════════════ 02 ══════════════ */
    {
      id: "link-layer",
      num: "02",
      moduleId: "net-a",
      title: "链路层与局域网交换",
      motto: "IP 决定跨网终点，MAC 决定这一跳把帧递给谁。",
      emblem: "MAC / ARP",
      sublabs: [
        {
          id: "arp",
          title: "ARP 广播寻址与欺骗投毒",
          stageTitle: "局域网广播风暴 · IP → MAC 映射与 ARP Cache 投毒",
          badgeType: "bug",
          funcName: "resolve_arp_or_spoof()",
          fileName: "arp_proto.rfc",
          code: [
            "mac = arp_cache.lookup(target_ip = \"192.168.1.1\");",
            "if (mac == MISS) {",
            "  broadcast(FF:FF:FF:FF:FF:FF, \"Who has 192.168.1.1? Tell 192.168.1.10\");",
            "  reply = recv_unicast(\"192.168.1.1 is at GW:00:11\");",
            "  arp_cache[\"192.168.1.1\"] = \"GW:00:11\"; // 正常写入网关 MAC",
            "}",
            "// [ARP 欺骗漏洞] 攻击者伪造 Gratuitous ARP 应答直接覆盖无状态缓存!",
            "arp_cache[\"192.168.1.1\"] = \"EVIL:66:99\"; // 流量被劫持至中间人!"
          ],
          skeletonCode: [
            "mac = arp_cache.lookup(target_ip);",
            "if (mac == MISS) {",
            "  // TODO 1: 发送 L2 全 F 广播 ARP Request",
            "  // TODO 2: 接收目标主机单播 ARP Reply 并写入缓存",
            "}"
          ],
          quiz: {
            q: "为什么局域网内的攻击者只要不断伪造发送免费的 ARP Reply（声明自己是网关 IP），就能让受害主机把流量发给自己？",
            options: [
              "因为 ARP 协议有强密码学数字签名，但受害者密钥过期",
              "因为经典 ARP 是无状态、无身份认证的广播/单播信任机制，后到的应答直接覆盖缓存",
              "因为交换机硬件不允许设置静态 ARP 绑定",
              "因为 ARP 运行在 TCP 80 端口，容易被 HTTP 注入"
            ],
            answer: 1,
            rightFeedback: "精准！经典 ARP 协议设计于信任内网的时代，不校验应答者身份也不要求必须先发过请求，因此直接覆写 ARP Cache 导致中间人劫持。",
            wrongFeedback: "提示：ARP 是 L2/L3 之间的无认证协议，主机收到声称某 IP 对应某 MAC 的 Reply 会直接更新缓存表。"
          },
          practice: [
            "为什么主机访问公网 IP 时，ARP 查询的是默认网关的 IP 而不是目标公网 IP？",
            "企业交换机是如何利用 DAI（Dynamic ARP Inspection）结合 DHCP Snooping 防御 ARP 欺骗的？",
            "Gratuitous ARP（免费 ARP）在正常高可用主备切换（VIP 漂移）中有何正当用途？"
          ]
        },
        {
          id: "switch",
          title: "交换机 MAC 自学习与转发",
          stageTitle: "二层交换矩阵 · 泛洪学习、MAC 表老化与精准单播",
          badgeType: "algo",
          funcName: "switch_learn_and_forward()",
          fileName: "l2_switch.rfc",
          code: [
            "Frame f = rx_port[in_port].recv();",
            "mac_table[f.src_mac] = { port: in_port, ttl: 300s }; // 逆向自学习源 MAC",
            "entry = mac_table.lookup(f.dst_mac);",
            "if (entry == FOUND && entry.port != in_port) {",
            "  tx_port[entry.port].send(f);                      // 精准单播转发",
            "} else if (entry == MISS || is_broadcast(f.dst_mac)) {",
            "  flood_all_ports_except(in_port, f);               // 未知单播泛洪",
            "} else { drop(f); }                                 // 同端口过滤"
          ],
          skeletonCode: [
            "Frame f = rx_port[in_port].recv();",
            "// TODO 1: 根据帧的源 MAC 和入端口更新 MAC 转发表",
            "// TODO 2: 查询目的 MAC，命中则单播，未命中则除入端口外泛洪"
          ],
          quiz: {
            q: "二层交换机的 CAM/MAC 转发表中记录的端口映射是通过什么信息“学习”到的？",
            options: [
              "读取收到数据帧的目的 MAC 地址与目的端口",
              "读取收到数据帧的源 MAC 地址与入端口号（in_port）",
              "定时向每台主机发送 ICMP Ping 探测包",
              "从 DNS 根服务器同步全网 MAC 列表"
            ],
            answer: 1,
            rightFeedback: "正确！交换机看帧的源 MAC 来记住“谁在哪个口”，再查帧的目的 MAC 决定把帧从哪个口发出去。",
            wrongFeedback: "别弄反了：刚发帧出来的设备所在端口只可能和它的“源 MAC”绑定；如果按目的 MAC 学，那帧还没发出去呢！"
          },
          practice: [
            "如果两台交换机之间接了两条网线形成物理环路，未知单播泛洪会发生什么灾难？",
            "STP（生成树协议）是如何通过阻塞冗余端口消除二层广播风暴的？",
            "对比集线器（Hub，L1）与交换机（Switch，L2）在冲突域隔离上的本质区别。"
          ]
        }
      ]
    },

    /* ══════════════ 03 ══════════════ */
    {
      id: "ip-nat",
      num: "03",
      moduleId: "net-a",
      title: "IPv4 编址、CIDR 与 NAT",
      motto: "路由表不只看匹配谁，而是永远挑选前缀最长的那一条。",
      emblem: "LPM / NAT",
      sublabs: [
        {
          id: "cidr",
          title: "CIDR 子网掩码与最长前缀匹配",
          stageTitle: "路由器转发表 · 按位与掩码运算与 Longest Prefix Match",
          badgeType: "algo",
          funcName: "longest_prefix_match()",
          fileName: "ip_cidr.rfc",
          code: [
            "uint32 dst = parse_ip(\"192.168.10.75\");",
            "Route best = null; int best_len = -1;",
            "for (Route r : routing_table) {",
            "  uint32 masked = dst & mask_from_len(r.prefix_len);",
            "  if (masked == r.network && r.prefix_len > best_len) {",
            "    best = r; best_len = r.prefix_len; // 更新为更具体的最长前缀!",
            "  }",
            "}",
            "forward_to_next_hop(best.next_hop, best.iface, ttl - 1);"
          ],
          skeletonCode: [
            "Route best = null;",
            "for (Route r : routing_table) {",
            "  // TODO 1: 用 r.prefix_len 对应的子网掩码对 dst 做按位与",
            "  // TODO 2: 若等于 r.network 且 prefix_len 更长，替换 best",
            "}"
          ],
          quiz: {
            q: "路由器转发表中有三条都能匹配目的 IP 192.168.10.75 的表项：0.0.0.0/0、192.168.0.0/16 和 192.168.10.64/26，路由器最终会走哪一条？",
            options: [
              "0.0.0.0/0（默认路由优先级最高）",
              "192.168.0.0/16（匹配范围越大越好）",
              "192.168.10.64/26（最长前缀匹配：/26 > /16 > /0）",
              "随机负载均衡这三条路由"
            ],
            answer: 2,
            rightFeedback: "正确！192.168.10.64/26 的前缀长度是 26，最精确具体，命中 LPM（最长前缀匹配）原则，只有更精确规则都失配时才会兜底走 0.0.0.0/0。",
            wrongFeedback: "记住铁律：IP 路由转发遵循 Longest Prefix Match（最长前缀匹配），前缀位数越多（掩码越长）优先级越高。"
          },
          practice: [
            "192.168.10.64/26 子网的网络号、广播地址和可用主机 IP 数量分别是多少？",
            "为什么核心骨干路由器常用前缀树（Radix Tree / Trie）或 TCAM 硬件加速 LPM 查找？",
            "路由聚合（Route Aggregation）如何把多个连续 /24 合并成一条 /22 从而减小 BGP 路由表？"
          ]
        },
        {
          id: "nat",
          title: "NAPT 端口映射转换",
          stageTitle: "内网出海网关 · 私网 IP:Port ↔ 公网 IP:Port 双向翻译",
          badgeType: "wire",
          funcName: "napt_translate_packet()",
          fileName: "nat_gateway.rfc",
          code: [
            "// [Outbound] 内网主机 192.168.1.5:51000 -> 公网 93.184.216.34:443",
            "nat_port = alloc_port(203.0.113.1); // 分配公网映射端口 60001",
            "nat_table[{priv:\"192.168.1.5:51000\"}] = \"203.0.113.1:60001\";",
            "pkt.src_ip = 203.0.113.1; pkt.src_port = 60001; recalc_checksum(pkt);",
            "// [Inbound] 回包目的为 203.0.113.1:60001",
            "priv = nat_table.reverse_lookup(\"203.0.113.1:60001\");",
            "pkt.dst_ip = priv.ip; pkt.dst_port = priv.port; recalc_checksum(pkt);"
          ],
          skeletonCode: [
            "// Outbound: 记录私网五元组 -> 公网IP:新端口，改写 SrcIP/SrcPort",
            "// Inbound:  反查公网映射端口，改写 DstIP/DstPort 递送给内网原主机"
          ],
          quiz: {
            q: "经典 NAPT（网络地址端口转换）允许局域网内成百上千台设备共享同一个公网 IP 同时访问外部网页，它区分回包该交给哪台内网主机的关键依据是什么？",
            options: [
              "在 IP 头里塞入内网主机的 MAC 地址",
              "NAT 映射表里记录的公网临时端口号（Dst Port）",
              "要求外网服务器在 HTTP Body 里回传私网 IP",
              "靠内网所有主机轮流分时复用公网 IP"
            ],
            answer: 1,
            rightFeedback: "对极了！纯 Basic NAT 只能 1:1 映射 IP；正是 NAPT 把“公网端口”也纳入映射键，让不同内网机器映射到同一个公网 IP 的不同端口（如 60001 vs 60002），从而做到多对一复用。",
            wrongFeedback: "提示：MAC 不过路由，外网服务器也看不见私网 IP。网关能区分同一公网 IP 下多台内网机器，全靠改写和反查 L4 端口号。"
          },
          practice: [
            "既然 NAT 修改了 IP 和 Port，为什么路由器还必须重算 IP 首部校验和和 TCP/UDP 伪首部校验和？",
            "两台同在对称型（Symmetric NAT）后面的电脑为什么很难直接 P2P 打洞直连？",
            "IPv6 地址多到给每粒沙子分配一个，彻底消除 NAT 后对端到端安全（IPsec）有何意义？"
          ]
        }
      ]
    },

    /* ══════════════ 04 ══════════════ */
    {
      id: "routing",
      num: "04",
      moduleId: "net-a",
      title: "动态路由协议与环路",
      motto: "全局上帝视角求最短路 vs 邻里道听途说引发的无穷计数。",
      emblem: "OSPF / RIP",
      sublabs: [
        {
          id: "ospf",
          title: "OSPF 链路状态最短路径",
          stageTitle: "Dijkstra SPF 树 · 泛洪 LSA 同步 LSDB 后独立算路",
          badgeType: "algo",
          funcName: "ospf_dijkstra_spf()",
          fileName: "ospf_spf.rfc",
          code: [
            "flood_lsa_to_area(self_links);            // 1. 全域洪泛 LSA",
            "LSDB graph = sync_identical_lsdb();       // 2. 全网建立同一张拓扑图",
            "dist[root] = 0; pq.push({root, 0});",
            "while (!pq.empty()) {",
            "  u = pq.pop_min();                       // 3. 贪心取出当前代价最小节点",
            "  for (edge (u -> v, cost) : graph[u]) {",
            "    if (dist[u] + cost < dist[v]) { dist[v] = dist[u] + cost; parent[v] = u; }",
            "  }",
            "}"
          ],
          skeletonCode: [
            "// 1. 洪泛链路状态通告 LSA，保证 Area 内每台路由器 LSDB 一致",
            "// 2. 以自己为根运行 Dijkstra 算法计算最小代价生成树 SPF",
            "// 3. 提取直连下一跳写入本地路由转发表"
          ],
          quiz: {
            q: "OSPF 与 RIP 相比，为什么 OSPF 收敛更快且天然不会产生永久路由环路？",
            options: [
              "因为 OSPF 每 30 秒把整张路由表广播给相邻路由器",
              "因为 OSPF 交换全局拓扑快照（LSA）后各自在统一 LSDB 上跑 Dijkstra，且以带宽计算 Cost 而非只看跳数",
              "因为 OSPF 强制要求所有网络链路必须连成环形",
              "因为 OSPF 运行在 UDP 520 端口并禁用了 TTL"
            ],
            answer: 1,
            rightFeedback: "满分理解！每个 OSPF 路由器手中都有一张完全相同的完整网络地图（LSDB），各自独立算出无环的 SPF 最短路径树，不依赖邻居“道听途说”的距离估值。",
            wrongFeedback: "注意区分：每 30 秒传整张路由表且看跳数的是 RIP；OSPF 洪泛的是相邻链路状态 LSA。"
          },
          practice: [
            "为什么大型 OSPF 网络要划分为 Area 0 骨干区域和多个非骨干区域，而不把几千台路由器全放一个区域跑 Dijkstra？",
            "如果一条千兆链路和一条百兆链路并存，OSPF 默认参考带宽 100Mbps 会导致什么误判，如何调优？",
            "BGP 被称为路径矢量协议（Path Vector），为什么 AS 之间选路不用 OSPF？"
          ]
        },
        {
          id: "rip",
          title: "距离向量与路由环路 / TTL 归零",
          stageTitle: "Count-to-Infinity 灾难 · 断网后的慢收敛与 TTL 熔断",
          badgeType: "bug",
          funcName: "rip_bellman_ford_loop()",
          fileName: "rip_dv.rfc",
          code: [
            "// 正常: R1->R2->Net(cost=1), R1 表中 Net 代价=2",
            "R2.link_to(Net) = DOWN; R2.table[Net] = INF(16);",
            "// [💥 Count-to-Infinity] R1 在收到 R2 断网消息前先发来了旧表!",
            "R2.recv_from(R1, \"Net via R1 cost=2\");",
            "R2.table[Net] = 2 + 1 = 3; // R2 以为 R1 还有路，指向了 R1!",
            "// 环路形成: R1 <-> R2 互相踢皮球，代价从 3 慢慢爬到 16",
            "pkt.ttl--; if (pkt.ttl == 0) send_icmp_time_exceeded(pkt.src);"
          ],
          skeletonCode: [
            "// Bellman-Ford 异步交换导致 R1->R2 互指环路",
            "// 触发 IP 包在 R1 <-> R2 间乒乓跳动，每跳 TTL 减 1",
            "// TTL 归零时丢弃数据包并回送 ICMP Time Exceeded"
          ],
          quiz: {
            q: "在距离向量（如 RIP）出现暂时性的路由器互指环路时，是什么机制阻止了三层 IP 数据包在网线里永生永世死循环跑下去？",
            options: [
              "L2 以太网帧的 FCS 校验位",
              "IP 头部每经过一跳路由器就会减 1 的 TTL（生存时间）字段",
              "TCP 头部的 URG 紧急指针",
              "DNS 记录的刷新间隔"
            ],
            answer: 1,
            rightFeedback: "正确！正是 IPv4 头部的 TTL（以及 IPv6 的 Hop Limit）每次过三层设备就减 1，归零后立即丢弃并回发 ICMP Type 11 超时报文，这也是 traceroute 的核心原理！",
            wrongFeedback: "思考 IP 层防范死循环的保险丝：每跳递减 1，减到 0 就必须丢弃的字段叫 TTL（Time To Live）。"
          },
          practice: [
            "水平分割（Split Horizon）和毒性逆转（Poison Reverse）能解决两跳环路，但能彻底根治三台及以上路由器形成的环路吗？",
            "为什么 RIP 把最大有效跳数死死限定为 15（16 即不可达）？",
            "解释命令行工具 traceroute 是如何故意构造 TTL=1, 2, 3... 的探测包画出整条互联网路径的。"
          ]
        }
      ]
    },

    /* ══════════════ 05 ══════════════ */
    {
      id: "tcp-conn",
      num: "05",
      moduleId: "net-b",
      title: "TCP 连接建立与优雅关闭",
      motto: "三次握手确认双方收发皆通，四次挥手只因半关闭还想把话说完。",
      emblem: "SYN / FIN",
      sublabs: [
        {
          id: "handshake",
          title: "TCP 三次握手与失效 SYN 灾难",
          stageTitle: "双端状态机 · ISN 序列号同步与两次握手的陈旧连接危机",
          badgeType: "bug",
          funcName: "tcp_three_way_handshake()",
          fileName: "tcp_conn.rfc",
          code: [
            "Client(CLOSED) -> Server(LISTEN):  SYN, seq = x(100);     // 1. 试探去程+同步ISN",
            "Client <- Server(SYN_RCVD):       SYN+ACK, seq=y(300), ack=x+1;",
            "Client(ESTABLISHED) -> Server:    ACK, seq=x+1, ack=y+1;  // 3. 确认回程,双方就绪",
            "// [💥 若只有两次握手] 迟到的旧 SYN 到达服务端:",
            "Server_2way.recv(stale_SYN, seq=old_50) -> ESTABLISHED!;  // 服务端空开连接死等!",
            "// 而在三次握手中，Client 收到非法 ack=old_51 会直接回 RST 终止陈旧半连接:",
            "Client.recv(stale_SYN_ACK) -> send_RST(seq=old_51);"
          ],
          skeletonCode: [
            "// 1. Client 发送 SYN (seq=x) -> 进入 SYN_SENT",
            "// 2. Server 回复 SYN+ACK (seq=y, ack=x+1) -> 进入 SYN_RCVD",
            "// 3. Client 回复 ACK (ack=y+1) -> 双方进入 ESTABLISHED"
          ],
          quiz: {
            q: "RFC 793 规定 TCP 建连至少需要三次握手而不是两次，最核心的协议设计原因是什么？",
            options: [
              "三次握手能让传输层自动开启 TLS 加密",
              "防止历史滞留在网络中的失效 SYN 报文突然到达服务端，导致服务端单方面误开连接浪费资源，并同步双方初始序列号",
              "因为客户端一次只能发送 1 字节",
              "为了故意拖慢 HTTP 请求防止 DDoS"
            ],
            answer: 1,
            rightFeedback: "非常透彻！如果只握手两次，服务端收到一个绕路延迟半分钟才到的旧 SYN 后立刻进入 ESTABLISHED 分配内存等待，而客户端根本不认这笔账。三次握手时客户端通过发 RST 把旧连接扼杀在 SYN_RCVD！",
            wrongFeedback: "再回想一下：为什么服务端光回一次 SYN+ACK 还不敢进入 ESTABLISHED？它得等客户端确认自己发过去的序列号和“不是历史幽灵包”。"
          },
          practice: [
            "SYN Flood 攻击如何打满服务端的半连接队列（SYN Queue）？Linux 内核的 SYN Cookie 如何无状态抵御它？",
            "为什么每次新建连接的初始序列号 ISN 要随机随时间变化，而不能总是从 0 或 1 开始？",
            "TCP Fast Open (TFO) 如何在满足什么条件下，实现首次 SYN 包就携带 HTTP 数据以节省 1 个 RTT？"
          ]
        },
        {
          id: "wave",
          title: "四次挥手与 2MSL TIME_WAIT",
          stageTitle: "全双工解体 · TIME_WAIT 等 2MSL 与 CLOSE_WAIT 泄漏警报",
          badgeType: "bug",
          funcName: "tcp_four_way_teardown()",
          fileName: "tcp_close.rfc",
          code: [
            "Client(FIN_WAIT_1) -> Server: FIN, seq=u;                 // 1. 主动方: 我不发了",
            "Client(FIN_WAIT_2) <- Server(CLOSE_WAIT): ACK, ack=u+1;   // 2. 服务端可能还有数据要发",
            "// ... Server 继续发送完剩余响应后调用 close(fd) ...",
            "Client(TIME_WAIT)  <- Server(LAST_ACK): FIN, seq=w;       // 3. 被动方: 我也发完了",
            "Client -> Server(CLOSED): ACK, ack=w+1;                   // 4. 末次 ACK & 静候 2MSL",
            "// [💥 编程 Bug] 服务端忘记调用 socket.close():",
            "Server_Bug: stays_in(CLOSE_WAIT) forever -> fd_leak();    // 句柄耗尽拒服!"
          ],
          skeletonCode: [
            "// 1. 主动方 close() 发 FIN -> FIN_WAIT_1",
            "// 2. 被动方内核先回 ACK -> CLOSE_WAIT；等应用层也 close() 再发 FIN",
            "// 3. 主动方回最后 ACK 后进入 TIME_WAIT 等待 2MSL 才彻底释放端口"
          ],
          quiz: {
            q: "在线上服务器排查问题时，如果 `ss`/`netstat` 发现后端 Java/Go 进程挂着海量 `CLOSE_WAIT` 状态的连接且一直不消失，根本原因通常是什么？",
            options: [
              "客户端网络太差，最后的 ACK 在 2MSL 内丢包了",
              "本端应用程序收到对方 FIN 后进入了 CLOSE_WAIT，但代码有 Bug（如忘记关闭 HTTP Response Body 或连接泄漏），迟迟没有调用 close()",
              "操作系统忘记开启 TIME_WAIT 快速回收",
              "路由器把 FIN 包转发错了"
            ],
            answer: 1,
            rightFeedback: "一线排查金科玉律！TIME_WAIT 多在主动关闭方出现，属于正常协议保护；而大量持久的 CLOSE_WAIT 100% 是被动关闭方的应用程序没及时 `close()` 释放 socket！",
            wrongFeedback: "分清角色：`TIME_WAIT` 是主动关的一方等 2MSL；`CLOSE_WAIT` 是被动关的一方内核已经回完 ACK，正等着自己这边的应用代码调 `close()`。"
          },
          practice: [
            "主动关闭方在 TIME_WAIT 等待 2 个 MSL（Maximum Segment Lifetime）有哪两大核心作用？",
            "服务端出现大量 TIME_WAIT 端口耗尽时，为什么不推荐开启 `tcp_tw_recycle`（Linux 4.12 已移除），而更推荐长连接复用？",
            "如果主动方在 FIN_WAIT_2 收到服务端 FIN 时直接发了 RST 而不是 ACK，会跳过 TIME_WAIT 吗？有什么副作用？"
          ]
        }
      ]
    },

    /* ══════════════ 06 ══════════════ */
    {
      id: "tcp-flow",
      num: "06",
      moduleId: "net-b",
      title: "流量控制与拥塞控制",
      motto: "rwnd 保护接收方不被淹没，cwnd 保护互联网高速路不被堵死。",
      emblem: "CWND / RWND",
      sublabs: [
        {
          id: "sliding",
          title: "滑动窗口与 3 次冗余 ACK 快重传",
          stageTitle: "流水线传输 · Sent/In-Flight/Usable 窗口与 Fast Retransmit",
          badgeType: "bug",
          funcName: "tcp_sliding_window_fast_rtx()",
          fileName: "tcp_window.rfc",
          code: [
            "send_win = min(cwnd, recv_rwnd);             // 发送上限受对端接收窗口制约",
            "send_pkt(seq=1); send_pkt(seq=2); send_pkt(seq=3); // 流水线连续发出",
            "// [💥 丢包模拟] pkt(seq=2) 在半路被路由器拥塞丢弃!",
            "recv(seq=1) -> reply_ACK(ack=2);             // 1 已按序到达，期待 2",
            "recv(seq=3) -> reply_ACK(ack=2);             // 乱序到达，仍只能索要 2 (DupACK #1)",
            "recv(seq=4) -> reply_ACK(ack=2); recv(seq=5) -> reply_ACK(ack=2); // DupACK #2, #3!",
            "if (dup_ack_count == 3) fast_retransmit(seq=2); // 不必干等 RTO 超时，立刻重传!"
          ],
          skeletonCode: [
            "// 连续发出 window 内的分组 seq=1..N",
            "// 若中间 seq=2 丢失，后续乱序包触发接收端连发 ACK(ack=2)",
            "// 发送端集齐 3 个重复 ACK(DupACK) 立即快重传 seq=2"
          ],
          quiz: {
            q: "当 TCP 接收方按序收到了 seq=1，但 seq=2 丢失，随后陆续收到了 seq=3、4、5 时，接收方为什么会连续回传多个相同的 `ack=2`？",
            options: [
              "接收方缓冲区已损坏，陷入死循环",
              "因为 TCP 累计确认（Cumulative ACK）只能确认按序到达的最大连续字节边界，借此向发送端发出失序告警（触发快重传）",
              "接收方在请求把后面窗口扩大到 2 倍",
              "因为 TCP 不支持选择性接收乱序包"
            ],
            answer: 1,
            rightFeedback: "非常准确！累计确认就像接龙，缺了第 2 块后面的哪怕都暂存在缓冲里也不能向前推进确认号，连发 3 个 DupACK 正好提醒发送端立刻 Fast Retransmit，而不必傻等漫长的 RTO 超时！",
            wrongFeedback: "提示：TCP 接收方其实会缓存 seq=3、4、5（尤其有 SACK 时），但累计确认号 ack 只能停在缺口位置 seq=2。"
          },
          practice: [
            "如果只丢了这批窗口的最后一个包（后续没包触发 3 个 DupACK），发送方最终靠什么兜底重传？",
            "TCP SACK（选择性确认）如何在 DupACK 的基础上告诉发送端“3、4、5 我其实已经收到了”？",
            "当接收方通告 rwnd=0（零窗口）暂停发送后，万一之后的窗口恢复通知包也丢了会死锁吗？TCP 怎么破局？"
          ]
        },
        {
          id: "congestion",
          title: "慢启动、拥塞避免与快恢复曲线",
          stageTitle: "动态带宽探针 · cwnd 指数爬坡、线性探测、RTO 归 1 vs 快恢复折半",
          badgeType: "algo",
          funcName: "tcp_congestion_control()",
          fileName: "tcp_cc.rfc",
          code: [
            "cwnd = 1; ssthresh = 16;                     // Slow Start 初始指数爬坡",
            "on_new_ack(): cwnd += (cwnd < ssthresh) ? 1 : (1.0 / cwnd); // 过阈值转线性",
            "// 事件 A: 收到 3 个 DupACK (轻度拥塞，还有后续包能到达说明路没完全断)",
            "on_3_dupack(): ssthresh = cwnd / 2; cwnd = ssthresh + 3; // Fast Recovery (Reno)",
            "// 事件 B: RTO 超时重传 (重度拥塞，连 DupACK 都没回来!)",
            "on_rto_timeout(): ssthresh = cwnd / 2; cwnd = 1;         // 退回慢启动重爬!"
          ],
          skeletonCode: [
            "// cwnd < ssthresh: 每 RTT 翻倍 (指数增长: 1->2->4->8->16)",
            "// cwnd >= ssthresh: 每 RTT +1 MSS (拥塞避免线性增长)",
            "// 3xDupACK -> ssthresh=cwnd/2, cwnd=ssthresh (快恢复)",
            "// RTO Timeout -> ssthresh=cwnd/2, cwnd=1 (断崖回退慢启动)"
          ],
          quiz: {
            q: "在经典 TCP Reno 拥塞控制中，“收到 3 个冗余 ACK”和“发生 RTO 超时”都会触发降速，但两者对 `cwnd` 的处理有何区别？",
            options: [
              "完全没区别，两者都把 cwnd 狠狠清零重来",
              "3 个冗余 ACK 认为只是轻微丢包，进入快恢复（cwnd 减半附近）；RTO 超时认为网络彻底堵死，直接把 cwnd 打回 1 重新慢启动",
              "RTO 超时只把 cwnd 减 1，3 个冗余 ACK 才打回 1",
              "两者都会把 ssthresh 设为无穷大"
            ],
            answer: 1,
            rightFeedback: "满分洞察！能收到 3 个冗余 ACK 说明后续还有好几个包成功穿过了路由器到达对端，路没彻底断，所以不必跌回 1；而 RTO 意味着一整段时间毫无回音，只能按最严重的断网退避处理。",
            wrongFeedback: "思考信号强弱：有 DupACK 代表通道还在流动（轻拥塞 -> 折半快恢复）；RTO 代表死寂超时（重拥塞 -> 打回 1 慢启动）。"
          },
          practice: [
            "为什么把一开始每 RTT 翻倍的阶段叫做“慢启动（Slow Start）”？它是相对谁慢？",
            "传统基于丢包的 Reno/CUBIC 在路由器深队列（Bufferbloat）场景下为什么会拉高延迟？Google BBR 如何改用测量带宽与最小 RTT？",
            "短连接下载小文件场景中，为什么初始拥塞窗口（IW10）比早期的 IW1/IW2 显著加快了网页首屏打开速度？"
          ]
        }
      ]
    },

    /* ══════════════ 07 ══════════════ */
    {
      id: "http-dns",
      num: "07",
      moduleId: "net-b",
      title: "DNS 解析与 HTTP 协议演进",
      motto: "从串行排队到帧多路复用，再到基于 UDP 彻底消灭传输层队头阻塞。",
      emblem: "DNS / HTTP3",
      sublabs: [
        {
          id: "dns",
          title: "DNS 递归与迭代解析链路",
          stageTitle: "域名电话簿 · 本地缓存 → Recursive Resolver → Root → TLD → Auth",
          badgeType: "wire",
          funcName: "resolve_dns_hierarchy()",
          fileName: "dns_tree.rfc",
          code: [
            "ans = browser_and_os_cache.get(\"api.example.com\");",
            "if (ans != HIT) { // 客户端向 Local DNS 发起【递归查询】",
            "  local_dns = ask_isp_resolver(\"api.example.com\");",
            "  // Local DNS 依次向层级服务器发起【迭代查询】:",
            "  tld_ns  = query_root_server(\".\");              // 1. 问根服务器: .com 在哪?",
            "  auth_ns = query_tld_server(\".com\", tld_ns);    // 2. 问 .com TLD: example.com 权威?",
            "  record  = query_auth_server(\"api.example.com\", auth_ns); // 3. 拿到 A 记录 + TTL",
            "  local_dns.cache_set(record, ttl=record.ttl);",
            "}"
          ],
          skeletonCode: [
            "// 1. 查浏览器/OS/hosts 缓存",
            "// 2. 本地解析器帮客户端递归跑腿：先后迭代询问 Root(.) -> TLD(.com) -> Authoritative"
          ],
          quiz: {
            q: "在完整的标准 DNS 解析中，PC 客户端向 Local DNS 解析器发起的是“递归查询”，而 Local DNS 依次去询问根（Root）、顶级域（TLD）和权威服务器通常采用什么方式？",
            options: [
              "每次都重新走 TCP 三次握手和 TLS 加密的广播查询",
              "迭代查询（每次被问的层级服务器只返回下一级线索 Referral，而不是亲自去跑完）",
              "ARP 反向解析",
              "全部由根域名服务器直接去逐层拉取结果再返回"
            ],
            answer: 1,
            rightFeedback: "正确！全世界几百亿台终端都要查域名，如果根服务器（Root）敢给所有人做递归跑腿早就被打崩了；因此根和 TLD 只做轻量级迭代指路（Referral），把跑腿工作留给分布在各地的递归解析器。",
            wrongFeedback: "想想分工减负：客户端偷懒让 Local DNS 递归跑完；Root 服务器体量受限，只负责指路下一跳（迭代查询）。"
          },
          practice: [
            "DNS 默认优先走 UDP 53 端口，但什么情况下 DNS 必须切换回 TCP 53？（提示：响应超长或主从区域同步）",
            "为什么修改域名 A 记录后，有时全球生效要等几分钟到几小时？这与哪个字段直接相关？",
            "DoH (DNS over HTTPS) 如何防止公共 Wi-Fi 或中间节点窥探与 DNS 劫持？"
          ]
        },
        {
          id: "http-evo",
          title: "HTTP/1.1 vs HTTP/2 vs HTTP/3 (QUIC)",
          stageTitle: "队头阻塞演化史 · 串行管线 vs 二进制流复用 vs QUIC 独立流",
          badgeType: "bug",
          funcName: "compare_http_generations()",
          fileName: "http_hol.rfc",
          code: [
            "// HTTP/1.1: 单连接串行阻塞 (只得开 6 个并发 TCP 续命)",
            "h1_send(reqA); wait_full(respA); h1_send(reqB); // 应用层队头阻塞!",
            "// HTTP/2: 单 TCP 内多路复用二进制帧 (Stream 1, 3, 5 交错并发)",
            "// [💥 TCP 队头阻塞] 若 Stream 1 的 TCP 包丢失:",
            "tcp_buf.stall_all_streams_waiting(lost_seq_of_stream1); // 连累 Stream 3, 5 全卡死!",
            "// HTTP/3 (QUIC over UDP): 每条 Stream 独立拥塞排序，丢 Stream 1 绝不卡 Stream 3!"
          ],
          skeletonCode: [
            "// H1: 同一 TCP 连接上请求 A 没回完，B 无法插队",
            "// H2: 单 TCP 帧复用消除应用层阻塞，但 TCP 内核字节流序强一致导致丢包全卡",
            "// H3: QUIC 在用户态基于 UDP 实现独立 Stream，彻底隔离丢包阻塞"
          ],
          quiz: {
            q: "HTTP/2 已经实现了在一条连接上多路复用并发传输多个请求的帧，为什么在弱网丢包环境下性能反而不如多开连接的 HTTP/1.1，从而催生了基于 UDP 的 HTTP/3 (QUIC)？",
            options: [
              "因为 HTTP/2 不支持 HTTPS 加密",
              "因为 HTTP/2 底层仍然共用同一条按字节序严格交付的 TCP 连接，一旦某个包丢失，内核会卡住所有上层逻辑流（TCP 传输层队头阻塞）",
              "因为 UDP 不需要拥塞控制可以直接无脑超速发包",
              "因为 HTTP/2 头部没有做压缩"
            ],
            answer: 1,
            rightFeedback: "一针见血！HTTP/2 把所有并发流都押在了一条 TCP 字节流上，操作系统 TCP 栈不认识上层的 Stream 边界，一个包丢了全连接挂起等待重传；QUIC 自己接管了可靠传输，做到了流间独立无锁！",
            wrongFeedback: "注意区分“应用层队头阻塞（H1->H2解决）”和“传输层 TCP 队头阻塞（H2 遗留 -> H3 QUIC 解决）”。"
          },
          practice: [
            "HTTP/3 跑在 UDP 上，那它岂不是不可靠了？QUIC 是如何兼顾可靠交付与拥塞控制的？",
            "移动设备从 Wi-Fi 切到 5G 导致本地 IP 变化时，传统 TCP 会断线重连，QUIC 靠什么字段实现连接无感迁移？",
            "对比 HPACK (H2) 与 QPACK (H3) 动态表为何必须适应乱序到达的包。"
          ]
        }
      ]
    },

    /* ══════════════ 08 ══════════════ */
    {
      id: "tls-sec",
      num: "08",
      moduleId: "net-b",
      title: "TLS 加密握手与攻防",
      motto: "非对称加密负责在公开信道安全交换密钥，对称加密负责高速运输字节流。",
      emblem: "TLS 1.3",
      sublabs: [
        {
          id: "handshake",
          title: "TLS 1.3 1-RTT 密钥协商",
          stageTitle: "密码学握手 · ClientHello(KeyShare) + ECDHE 前向安全 + AEAD 加密",
          badgeType: "wire",
          funcName: "tls13_ecdhe_handshake()",
          fileName: "tls13.rfc",
          code: [
            "C -> S: ClientHello(cipher=AES_GCM, key_share=g^a mod p); // 带上公钥份额!",
            "C <- S: ServerHello(key_share=g^b) + {Cert, CertVerify, Finished};",
            "shared_secret = ecdhe(a, g^b) == ecdhe(b, g^a);          // 仅需 1 RTT 得出主密钥!",
            "C -> S: {Finished} + Encrypted_HTTP_GET(AES_GCM_key);    // 紧接着直接发密文!",
            "// Forward Secrecy: 会话结束后销毁临时私钥 a, b，日后私钥泄漏也无法解密历史抓包!"
          ],
          skeletonCode: [
            "// 1. Client 猜中常用椭圆曲线，在 ClientHello 里直接带上 ECDHE 公钥分享 aG",
            "// 2. Server 回复 bG + CA 证书 + 签名验证 + Finished",
            "// 3. 双方各自算出一致的共享密钥，1 RTT 即开启全密文应用通信"
          ],
          quiz: {
            q: "相比 TLS 1.2 经典 RSA 握手需要 2-RTT 且不具备前向安全性，TLS 1.3 是如何做到 1-RTT 完成密钥协商并天生具备前向安全（Forward Secrecy）的？",
            options: [
              "直接取消服务端证书验证以节省一次往返",
              "废除静态 RSA 密钥交换，强制使用临时 ECDHE 并在首包 ClientHello 里直接预附常用 KeyShare 公钥份额",
              "把所有用户的对称密钥提前硬编码写死在浏览器安装包里",
              "改用明文 HTTP 头传递 AES 密钥"
            ],
            answer: 1,
            rightFeedback: "满分密码学直觉！TLS 1.3 只保留 ECDHE（临时椭圆曲线 Diffie-Hellman）密钥交换，且在第一条 ClientHello 就把公钥份额发出去了，服务端回 Hello 时立刻能算出会话密钥并把后续证书本身也加密起来。",
            wrongFeedback: "思考两个词：1-RTT 靠首包预带 KeyShare 参数省去来回猜曲线；前向安全靠每次临时生成的 ECDHE 私钥（用完即毁）。"
          },
          practice: [
            "什么是“前向安全性（Perfect Forward Secrecy）”？为什么静态 RSA 密钥交换在服务器私钥若干年后泄漏时会导致当年所有的抓包流量全被解密？",
            "TLS 握手明明用 ECDHE 就能商量出共同密钥，为什么还非得要 CA 数字证书和签名？",
            "TLS 1.3 的 0-RTT 早数据（Early Data）虽然快，但为什么只建议用于幂等 GET 请求而禁止直接用于扣款 POST？"
          ]
        },
        {
          id: "mitm",
          title: "数字签名与中间人伪造拦截",
          stageTitle: "CA 信任链护盾 · 证书签名校验与伪造公钥中间人拦截",
          badgeType: "bug",
          funcName: "verify_ca_chain_vs_mitm()",
          fileName: "pki_mitm.rfc",
          code: [
            "// [💥 主动中间人攻击] Mallory 截获 ClientHello 并替换下发自己的假证书:",
            "fake_cert = { subj:\"bank.com\", pubkey: M_pub, sig: sign(fake, M_priv) };",
            "digest = sha256(cert.tbs_data);                 // 客户端独立计算证书摘要",
            "expected = rsa_decrypt_with_CA_pub(cert.sig, CA_Root.pubkey);",
            "if (digest != expected || cert.subj != \"bank.com\") {",
            "  abort_tls(\"NET::ERR_CERT_AUTHORITY_INVALID\"); // 信任链验签失败，强行熔断!",
            "}"
          ],
          skeletonCode: [
            "// 1. 提取证书正文做 SHA-256 哈希 -> digest",
            "// 2. 用系统内置可信 CA 公钥解开证书签名 -> expected",
            "// 3. 核对摘要一致且域名匹配；否则拦截伪造证书并报错"
          ],
          quiz: {
            q: "当中间人攻击者截获网站流量并试图用自己生成的一套公私钥冒充 `bank.com` 与用户建连时，浏览器靠什么发现它是个假冒者？",
            options: [
              "检查服务端 IP 地址最后一位是不是偶数",
              "用操作系统内置的可信根 CA 公钥验签该证书，发现签名对不上或签发者不受信任，且攻击者拿不出对应域名的 CA 合法私钥签名",
              "向银行发送短信验证码确认",
              "判断 HTTP 响应里有没有挂安全锁图标图片"
            ],
            answer: 1,
            rightFeedback: "完全正确！如果没有 CA 签名背书，ECDHE 密钥协商本身防不住主动中间人换钥匙；正是操作系统预装的 CA 根公钥通过非对称验签锁死了“公钥 ↔ 域名”的真实归属。",
            wrongFeedback: "提示：公钥加密本身人人都能生成一对公私钥；阻止随便谁自称 `bank.com` 的防线是操作系统信任库里的 CA 数字签名验算。"
          },
          practice: [
            "如果用户自己手动在电脑里安装了攻击者的“抓包工具根证书”（如调试代理证书），浏览器还会拦截他的 HTTPS 中间人解密吗？",
            "证书吊销列表（CRL）与 OCSP Stapling 是用来解决什么紧急场景的？",
            "为什么证书验证不仅校验签名是否合法，还要严格检查有效期和 SAN（Subject Alternative Name）域名匹配？"
          ]
        }
      ]
    }
  ];
})(window.DSL);
