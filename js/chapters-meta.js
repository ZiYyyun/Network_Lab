/* ═══════════════════════════════════════════════════════════════
   Cisco Packet Tracer 组网实战实验室 — 8 Chapters / 16 Sublabs
   ═══════════════════════════════════════════════════════════════ */
(function (DSL) {
  "use strict";

  DSL.MODULES = [
    { id: "pt-a", title: "模块 A · Packet Tracer 基础、交换与 VLAN" },
    { id: "pt-b", title: "模块 B · 路由协议、DHCP/NAT 与安全 ACL" }
  ];

  DSL.CHAPTERS = [
    /* ══════════════ 01 ══════════════ */
    {
      id: "pt-basics",
      num: "01",
      moduleId: "pt-a",
      title: "Packet Tracer 基础与 IOS CLI",
      motto: "上手思科的第一步：看懂设备连线灯号，熟练切换 > / # / (config)# / (config-if)# 四大模式。",
      emblem: "IOS CLI",
      sublabs: [
        {
          id: "cli-modes",
          title: "IOS 四大模式与端口开启 (no shutdown)",
          stageTitle: "Packet Tracer 基础配置 · 接口红灯转绿灯全过程",
          badgeType: "Cisco IOS CLI",
          funcName: "enable → conf t → int g0/0 → no sh",
          fileName: "01_ios_modes.cli",
          code: [
            "Router> enable",
            "Router# configure terminal",
            "Router(config)# hostname R1",
            "R1(config)# interface gigabitEthernet 0/0",
            "R1(config-if)# ip address 192.168.1.1 255.255.255.0",
            "R1(config-if)# no shutdown",
            "R1(config-if)# end",
            "R1# show ip interface brief"
          ],
          skeletonCode: [
            "Router> enable                 ! 进入特权模式 #",
            "Router# configure terminal     ! 进入全局配置模式 (config)#",
            "! TODO: 改名 R1 -> 进入 Gi0/0 -> 配 IP -> no shutdown 亮绿灯"
          ],
          quiz: {
            q: "在 Cisco Packet Tracer 里给路由器 Gi0/0 接口配完 IP 地址后，连线上的三角灯依然是**红色**，必须补上哪条命令？",
            options: [
              "switchport mode access",
              "no shutdown",
              "show running-config",
              "exit"
            ],
            answer: 1,
            rightFeedback: "正确！思科路由器接口默认处于 administratively down（红灯关闭）状态，必须执行 `no shutdown` 才能变绿灯 up/up！",
            wrongFeedback: "交换机端口默认开启，但路由器端口默认关闭，需要用 `no shutdown` 打开！"
          },
          practice: [
            "在 Packet Tracer 点开 R1 → CLI，用 `Tab` 键自动补全命令，用 `?` 查看当前模式可用参数。",
            "配置完毕后务必执行 `copy running-config startup-config`（简写 `wr`）防止重启丢配置。",
            "记住不同线缆选择：PC↔Switch、Switch↔Router 用直通线（Copper Straight-Through）；同级设备用交叉线或自动闪电线。"
          ]
        },
        {
          id: "pc-ping",
          title: "PC 配 IP 与 Ping PDU 抓包演示",
          stageTitle: "Packet Tracer Simulation · 绿色信封 ICMP Echo 往返测试",
          badgeType: "Packet Tracer",
          funcName: "PC0> ping 192.168.1.20",
          fileName: "02_pc_ping.cli",
          code: [
            "PC0> ipconfig /all            ! 检查 192.168.1.10/24 掩码与网关",
            "PC0> ping 192.168.1.20        ! 在 Simulation 模式发出 ICMP 信封",
            "Switch0: Fa0/1 -> Fa0/2       ! 交换机二层转发至 PC1",
            "PC1> Reply from 192.168.1.20  ! PC1 原路回复 Echo Reply",
            "PC0> Packets: Sent=4, Received=4, Lost=0 (0% loss)"
          ],
          skeletonCode: [
            "! PC0: 192.168.1.10 / 255.255.255.0",
            "! PC1: 192.168.1.20 / 255.255.255.0",
            "! TODO: 在 Desktop -> Command Prompt 执行 ping 192.168.1.20"
          ],
          quiz: {
            q: "在 Packet Tracer 右下角切换到 `Simulation` 模式后点击 `Add Simple PDU`（信封图标）测试 PC0 ping PC1，第一次常看到先发出了一个什么协议包？",
            options: [
              "OSPF Hello 包",
              "ARP 广播包（先获取对方 MAC 地址）",
              "SSH 密钥协商包",
              "DHCP Release 包"
            ],
            answer: 1,
            rightFeedback: "对！PC0 知道 PC1 的 IP 但不知道 MAC，所以必须先发出黄色/紫色的 ARP 包解析出 MAC 后，ICMP ping 才会正式发送！",
            wrongFeedback: "提示：局域网通信封装以太网帧必须先知道目的 MAC 地址，所以会先触发 ARP。"
          },
          practice: [
            "在 Packet Tracer 点开 PC0 → Desktop → IP Configuration，填写 IP 与默认网关。",
            "试试把 PC1 的掩码配成不同网段，再看 Simulation 面板里信封在哪个环节变红打叉。",
            "在 `Simulation` 面板双击信封查看 OSI Model 7 层封装对照。"
          ]
        }
      ]
    },

    /* ══════════════ 02 ══════════════ */
    {
      id: "switch-vlan",
      num: "02",
      moduleId: "pt-a",
      title: "交换机 VLAN 划分与 Trunk",
      motto: "一台 2960 交换机也能把广播域切成互不相扰的独立部门：Access 口接 PC，Trunk 口连交换机。",
      emblem: "VLAN / 802.1Q",
      sublabs: [
        {
          id: "vlan-access",
          title: "VLAN 10/20 隔离与 show vlan brief",
          stageTitle: "2960 交换机端口划归 · 同 VLAN 互通，跨 VLAN 直接隔离",
          badgeType: "Cisco 交换",
          funcName: "vlan 10 / switchport access vlan 10",
          fileName: "03_vlan_access.cli",
          code: [
            "Switch(config)# vlan 10",
            "Switch(config-vlan)# name Dev",
            "Switch(config)# vlan 20",
            "Switch(config-vlan)# name HR",
            "Switch(config)# interface range fa0/1 - 2",
            "Switch(config-if-range)# switchport mode access",
            "Switch(config-if-range)# switchport access vlan 10",
            "Switch# show vlan brief"
          ],
          skeletonCode: [
            "! TODO 1: 创建 VLAN 10 (Dev) 与 VLAN 20 (HR)",
            "! TODO 2: 把 Fa0/1-2 设为 access 并划入 VLAN 10"
          ],
          quiz: {
            q: "当 PC0 (Fa0/1, VLAN 10) 与 PC1 (Fa0/3, VLAN 20) 接在同一台未配路由的 2960 交换机上，即使它们配了同一网段 IP，互相 ping 会怎样？",
            options: [
              "完全正常互通",
              "无法互通！因为交换机严格隔离不同 VLAN 的广播域和二层转发",
              "前 2 个包通、后面不通",
              "交换机会自动合并两个 VLAN"
            ],
            answer: 1,
            rightFeedback: "正确！VLAN 的核心作用就是在二层隔离广播域；跨 VLAN 必须借助三层设备（单臂路由或三层交换机 SVI）。",
            wrongFeedback: "不同 VLAN 就像两台物理独立的交换机，二层帧不会互相转发。"
          },
          practice: [
            "在 Packet Tracer 里用 `show vlan brief` 检查每个端口归属。",
            "试试用 `interface range fa0/1 - 2` 批量给多个端口分配 VLAN。",
            "验证同在 VLAN 10 的 PC0 与 PC1 能正常 ping 通，不同 VLAN 则失败。"
          ]
        },
        {
          id: "trunk-8021q",
          title: "Trunk 干道与 802.1Q Tag 封装",
          stageTitle: "双交换机级联 · 一根 Trunk 网线同时承载 VLAN 10 与 VLAN 20",
          badgeType: "Cisco 交换",
          funcName: "switchport mode trunk",
          fileName: "04_trunk_8021q.cli",
          code: [
            "SW1(config)# interface gigabitEthernet 0/1",
            "SW1(config-if)# switchport mode trunk",
            "SW1(config-if)# switchport trunk allowed vlan 10,20",
            "SW2(config)# interface gigabitEthernet 0/1",
            "SW2(config-if)# switchport mode trunk",
            "SW1# show interfaces trunk"
          ],
          skeletonCode: [
            "! TODO: 将 SW1 与 SW2 相连的 Gi0/1 接口都设为 trunk 模式",
            "!       并允许 VLAN 10,20 通过"
          ],
          quiz: {
            q: "两台交换机通过一条 `Trunk` 链路互连，以太网帧离开 SW1 的 Trunk 口时会被打上什么标记，好让 SW2 知道它属于哪个 VLAN？",
            options: [
              "IP TTL 减 1",
              "IEEE 802.1Q 4 字节 VLAN Tag（包含 12 位 VLAN ID）",
              "TCP 滑动窗口号",
              "NAT 映射端口"
            ],
            answer: 1,
            rightFeedback: "满分！802.1Q 标签插在以太网帧头内，精准携带 12 位 VLAN ID（支持 1~4094），到达 SW2 后剥除标签送到对应 Access 口。",
            wrongFeedback: "提示：思科与业界通用的跨交换机 VLAN 标记协议叫做 IEEE 802.1Q。"
          },
          practice: [
            "执行 `show interfaces trunk` 查看 Native VLAN 与 Allowed VLANs。",
            "思考：如果不把级联口改成 Trunk，跨交换机的 VLAN 20 主机为什么通信失败？",
            "记住：接入 PC 的口用 `access`，连交换机/单臂路由的口用 `trunk`。"
          ]
        }
      ]
    },

    /* ══════════════ 03 ══════════════ */
    {
      id: "inter-vlan",
      num: "03",
      moduleId: "pt-a",
      title: "跨 VLAN 互通：单臂路由与 SVI",
      motto: "二层负责隔离，三层负责牵线——单臂路由靠子接口，三层交换靠 VLANIF SVI。",
      emblem: "dot1Q / SVI",
      sublabs: [
        {
          id: "roas",
          title: "单臂路由 Router-on-a-Stick",
          stageTitle: "一根物理线拆出 Gi0/0.10 & Gi0/0.20 · 打通 VLAN 10 ↔ 20",
          badgeType: "Cisco 路由",
          funcName: "int g0/0.10 + encapsulation dot1Q 10",
          fileName: "05_router_on_a_stick.cli",
          code: [
            "R1(config)# interface gigabitEthernet 0/0",
            "R1(config-if)# no shutdown",
            "R1(config)# interface gigabitEthernet 0/0.10",
            "R1(config-subif)# encapsulation dot1Q 10",
            "R1(config-subif)# ip address 192.168.10.1 255.255.255.0",
            "R1(config)# interface gigabitEthernet 0/0.20",
            "R1(config-subif)# encapsulation dot1Q 20",
            "R1(config-subif)# ip address 192.168.20.1 255.255.255.0"
          ],
          skeletonCode: [
            "! TODO 1: 先打开物理主接口 Gi0/0 (no shutdown)",
            "! TODO 2: 创建子接口 Gi0/0.10 / .20 并先配 encapsulation dot1Q 再配网关 IP"
          ],
          quiz: {
            q: "在 Cisco 路由器子接口 `Gi0/0.10` 上配置 IP 地址前，必须**先**输入哪条命令，否则 IOS 会报错？",
            options: [
              "switchport mode access",
              "encapsulation dot1Q 10",
              "ip routing",
              "router ospf 1"
            ],
            answer: 1,
            rightFeedback: "正确！必须先用 `encapsulation dot1Q 10` 绑定对应的 VLAN ID，IOS 才允许给该子接口配置网关 IP 地址！",
            wrongFeedback: "不告诉子接口它负责解哪个 VLAN 的 802.1Q 标签，路由器就不会让你配 IP。"
          },
          practice: [
            "别忘了把交换机连向 R1 的端口也配成 `switchport mode trunk`！",
            "把 VLAN 10 的 PC 默认网关设为 `192.168.10.1`，VLAN 20 设为 `192.168.20.1`。",
            "在 Packet Tracer Simulation 下观察数据包从 VLAN 10 上行到 R1、改写标签再下行到 VLAN 20。"
          ]
        },
        {
          id: "l3-svi",
          title: "三层交换机 3560 SVI 高速互通",
          stageTitle: "Multilayer Switch 3560 · ip routing + interface vlan 10/20",
          badgeType: "Cisco 交换",
          funcName: "ip routing + interface vlan 10",
          fileName: "06_l3_svi.cli",
          code: [
            "SW3560(config)# ip routing",
            "SW3560(config)# vlan 10",
            "SW3560(config)# vlan 20",
            "SW3560(config)# interface vlan 10",
            "SW3560(config-if)# ip address 192.168.10.1 255.255.255.0",
            "SW3560(config)# interface vlan 20",
            "SW3560(config-if)# ip address 192.168.20.1 255.255.255.0",
            "SW3560# show ip route"
          ],
          skeletonCode: [
            "! TODO 1: 在 3560 三层交换机开启 ip routing",
            "! TODO 2: 创建虚拟网关接口 interface vlan 10 与 vlan 20"
          ],
          quiz: {
            q: "在 Packet Tracer 中使用 3560 三层交换机给 `interface vlan 10` 和 `vlan 20` 配好了网关 IP，但跨 VLAN 仍不通，最常漏掉的一条命令是？",
            options: [
              "no vlan 1",
              "ip routing",
              "shutdown",
              "enable password"
            ],
            answer: 1,
            rightFeedback: "经典必考点！3560 默认关闭三层路由功能，必须敲上全局命令 `ip routing` 才能在多个 SVI 之间转发 IP 包！",
            wrongFeedback: "三层交换机默认工作在二层模式，需要全局开启路由转发命令 `ip routing`。"
          },
          practice: [
            "对比单臂路由（受限于单根链路带宽）与 3560 SVI（硬件 ASIC 线速转发）。",
            "执行 `show ip route` 验证两段直连网段 `C 192.168.10.0/24` 与 `C 192.168.20.0/24` 已上线。"
          ]
        }
      ]
    },

    /* ══════════════ 04 ══════════════ */
    {
      id: "stp-ether",
      num: "04",
      moduleId: "pt-a",
      title: "生成树 STP 与链路聚合",
      motto: "物理连成环是为了高可用冗余，STP 把其中一条端口变橙灯阻塞防广播风暴，EtherChannel 把双线捆成一条翻倍带宽。",
      emblem: "STP / LACP",
      sublabs: [
        {
          id: "stp-block",
          title: "STP 防环阻塞 (橙色灯 BLK)",
          stageTitle: "三台 2960 交换机成环 · 选根桥并阻断冗余口防止风暴",
          badgeType: "Cisco 交换",
          funcName: "spanning-tree vlan 1 priority 4096",
          fileName: "07_stp_loop.cli",
          code: [
            "! 三台交换机 SW1-SW2-SW3 物理成环 -> 潜在广播风暴!",
            "SW1(config)# spanning-tree vlan 1 priority 4096",
            "! 1. 选举 Bridge ID 最小的 SW1 成为 Root Bridge",
            "! 2. SW2 与 SW3 各自选出离根最近的 Root Port (绿灯 FWD)",
            "! 3. 冗余链路 SW3 Fa0/2 被置为 Alternate BLK (橙灯阻塞!)",
            "SW3# show spanning-tree"
          ],
          skeletonCode: [
            "! TODO: 降低 SW1 的 priority 使其成为 STP 根桥 (Root Bridge)",
            "!       观察 SW3 冗余端口变为橙色 BLK 状态阻断环路"
          ],
          quiz: {
            q: "在 Packet Tracer 把三台 2960 交换机连成一个三角形后，等待 30 秒会发现有一个端口的灯一直是**橙色**，这是为什么？",
            options: [
              "网线坏了需要换线",
              "STP 生成树协议主动将该冗余端口设为 Blocking（阻塞）状态，以打破二层环路防广播风暴",
              "交换机电源不足",
              "IP 地址冲突"
            ],
            answer: 1,
            rightFeedback: "正确！那个橙灯是 STP 在守护你的网络！一旦主链路断掉，这个橙灯口会自动切换成绿灯接管流量。",
            wrongFeedback: "三台交换机连成三角形如果没有 STP，广播包会死循环把全网打瘫；橙灯是正常防环阻塞！"
          },
          practice: [
            "在 Packet Tracer 里剪断 SW1-SW3 的主连线，观察 SW3 上原本橙灯的备用口如何自动转绿！",
            "执行 `show spanning-tree` 查看 Root ID 与每个端口的角色（Root / Desg / Altn）。"
          ]
        },
        {
          id: "etherchannel",
          title: "EtherChannel (LACP) 链路聚合",
          stageTitle: "双物理线捆绑 Po1 · 避免 STP 阻塞并让带宽翻倍",
          badgeType: "Cisco 交换",
          funcName: "channel-group 1 mode active",
          fileName: "08_etherchannel.cli",
          code: [
            "SW1(config)# interface range fa0/1 - 2",
            "SW1(config-if-range)# channel-group 1 mode active",
            "SW2(config)# interface range fa0/1 - 2",
            "SW2(config-if-range)# channel-group 1 mode active",
            "SW1(config)# interface port-channel 1",
            "SW1(config-if)# switchport mode trunk",
            "SW1# show etherchannel summary"
          ],
          skeletonCode: [
            "! TODO: 将 SW1/SW2 之间的 Fa0/1-2 都加入 LACP channel-group 1 mode active",
            "!       并在逻辑接口 port-channel 1 上配置 trunk"
          ],
          quiz: {
            q: "当两台交换机之间接了两条平行网线并配置 LACP `EtherChannel` 后，STP 会把这两条网线当成环路阻断其中一条吗？",
            options: [
              "会，永远阻塞第二条",
              "不会！逻辑上它们被合并成一条 Port-channel 1 (Po1)，带宽叠加且互为备份",
              "两条都会变成红灯",
              "只允许单向传输"
            ],
            answer: 1,
            rightFeedback: "正确！EtherChannel 让多条物理链路聚合成一条高带宽逻辑链路，既躲过了 STP 阻断又提供链路级容错。",
            wrongFeedback: "EtherChannel 的目的正是把多根物理线“伪装”成一根更粗的逻辑线 Po1。"
          },
          practice: [
            "执行 `show etherchannel summary` 确认看到 `Po1(SU)` 与 `Fa0/1(P) Fa0/2(P)`。",
            "注意捆绑前两端端口的速率、双工模式和 VLAN 配置必须一致。"
          ]
        }
      ]
    },

    /* ══════════════ 05 ══════════════ */
    {
      id: "static-route",
      num: "05",
      moduleId: "pt-b",
      title: "静态路由与默认路由",
      motto: "路由器只认识直连网段；想去远方网络，必须告诉它：目的网段 + 掩码 + 下一跳 IP。",
      emblem: "ip route",
      sublabs: [
        {
          id: "static-hop",
          title: "静态路由配置与 show ip route (S)",
          stageTitle: "双路由器跨网段通信 · R1 与 R2 双向静态指路",
          badgeType: "Cisco 路由",
          funcName: "ip route 目标网段 掩码 下一跳",
          fileName: "09_static_route.cli",
          code: [
            "! R1 认识 192.168.1.0 和 10.0.0.0，但不认识 192.168.2.0",
            "R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.0.2",
            "! 回程路由同样不能少! 否则有去无回 ping 不通",
            "R2(config)# ip route 192.168.1.0 255.255.255.0 10.0.0.1",
            "R1# show ip route"
          ],
          skeletonCode: [
            "! TODO 1: 在 R1 上配置去往 192.168.2.0/24 的静态路由，下一跳 10.0.0.2",
            "! TODO 2: 在 R2 上配置返回 192.168.1.0/24 的回程静态路由，下一跳 10.0.0.1"
          ],
          quiz: {
            q: "在双路由器实验里，如果你只在 R1 上配了去往 `192.168.2.0/24` 的静态路由，却忘了在 R2 上配回程路由，PC0 ping PC1 会出现什么现象？",
            options: [
              "完全正常通",
              "Request timed out！数据包能到达 PC1，但回包在 R2 被丢弃（有去无回）",
              "R1 端口直接变红灯",
              "PC0 自动获得公网 IP"
            ],
            answer: 1,
            rightFeedback: "关键实战经验！通信永远是双向的，静态路由实验 80% 的 ping 不通都是忘了配回程路由！",
            wrongFeedback: "回包也要查路由表；R2 不认识 PC0 所在的 192.168.1.0/24 就会把回包丢弃。"
          },
          practice: [
            "执行 `show ip route` 认准三种前缀：`C` 直连网段、`L` 本地接口 IP、`S` 静态路由。",
            "在 Simulation 模式里单步跟踪，亲眼验证“有去无回”时回包在 R2 变成红色叉号。"
          ]
        },
        {
          id: "default-route",
          title: "默认路由 0.0.0.0/0 (S* 出口指路)",
          stageTitle: "企业边缘路由器出海 · 所有未知网段统统丢给 ISP",
          badgeType: "Cisco 路由",
          funcName: "ip route 0.0.0.0 0.0.0.0 203.0.113.2",
          fileName: "10_default_route.cli",
          code: [
            "Edge(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.2",
            "! S* 代表默认候选路由 (Gateway of last resort)",
            "Edge# show ip route",
            "PC0> ping 8.8.8.8"
          ],
          skeletonCode: [
            "! TODO: 在边缘路由器配置默认路由指向 ISP 下一跳 203.0.113.2"
          ],
          quiz: {
            q: "路由器表项里标记为 `S* 0.0.0.0/0 [1/0] via 203.0.113.2` 的这条路由什么时候会被使用？",
            options: [
              "优先级最高，覆盖所有直连网段",
              "只有当所有更精确的路由表项都未匹配时，作为最后的兜底出口",
              "只用于局域网 ARP 解析",
              "永远不会被使用"
            ],
            answer: 1,
            rightFeedback: "正确！IP 转发遵循最长前缀匹配（LPM），`/0` 前缀最短，永远只在其他具体路由都不匹配时兜底出海。",
            wrongFeedback: "星号 `S*` 是最后之门（Gateway of last resort），不会抢直连路由的优先级。"
          },
          practice: [
            "在 `show ip route` 输出顶部确认 `Gateway of last resort is 203.0.113.2 to network 0.0.0.0`。",
            "企业内网末梢分支路由器几乎只需一条默认路由指向总部即可！"
          ]
        }
      ]
    },

    /* ══════════════ 06 ══════════════ */
    {
      id: "dynamic-route",
      num: "06",
      moduleId: "pt-b",
      title: "动态路由：OSPF 与 RIPv2",
      motto: "网络大了手工写静态路由会崩溃——让路由器自己用 OSPF 或 RIPv2 彼此通告网段并自动绕障。",
      emblem: "OSPF / RIPv2",
      sublabs: [
        {
          id: "ospf-single",
          title: "OSPF 单区域 Area 0 组网",
          stageTitle: "router ospf 1 · 通告反掩码网段 → 邻居 FULL → 路由表出现 O",
          badgeType: "Cisco 路由",
          funcName: "router ospf 1 / network ... area 0",
          fileName: "11_ospf_area0.cli",
          code: [
            "R1(config)# router ospf 1",
            "R1(config-router)# network 192.168.1.0 0.0.0.255 area 0",
            "R1(config-router)# network 10.0.0.0 0.0.0.3 area 0",
            "R2(config)# router ospf 1",
            "R2(config-router)# network 192.168.2.0 0.0.0.255 area 0",
            "R2(config-router)# network 10.0.0.0 0.0.0.3 area 0",
            "R1# show ip ospf neighbor",
            "R1# show ip route"
          ],
          skeletonCode: [
            "! TODO: 在 R1/R2 启用 router ospf 1 并用反掩码宣告各自直连网段到 area 0"
          ],
          quiz: {
            q: "在 Cisco IOS 配置 `OSPF` 的 `network` 命令时，网段后面跟的 `0.0.0.255` 叫做什么？",
            options: [
              "默认网关地址",
              "反掩码（Wildcard Mask，把子网掩码 255.255.255.0 按位取反）",
              "广播地址",
              "VLAN ID"
            ],
            answer: 1,
            rightFeedback: "满分！OSPF 使用反掩码：`0` 表示精确匹配，`1` 表示忽略；`/24` 对应 `0.0.0.255`，`/30` 对应 `0.0.0.3`。",
            wrongFeedback: "别和普通子网掩码搞混了，OSPF `network` 命令后面需要把掩码按位取反（Wildcard Mask）。"
          },
          practice: [
            "用 `show ip ospf neighbor` 确认邻接状态达到 `FULL`。",
            "用 `show ip route` 确认远端网段前缀为 `O`（OSPF，管理距离 AD=110）。"
          ]
        },
        {
          id: "rip-v2",
          title: "RIPv2 动态路由与无类汇总",
          stageTitle: "router rip → version 2 → no auto-summary → 路由表出现 R",
          badgeType: "Cisco 路由",
          funcName: "router rip / version 2 / no auto-summary",
          fileName: "12_rip_v2.cli",
          code: [
            "R1(config)# router rip",
            "R1(config-router)# version 2",
            "R1(config-router)# no auto-summary",
            "R1(config-router)# network 192.168.1.0",
            "R1(config-router)# network 10.0.0.0",
            "R1# show ip route"
          ],
          skeletonCode: [
            "! TODO: 启用 RIP, 切换 version 2, 关闭自动汇总 no auto-summary 并通告网段"
          ],
          quiz: {
            q: "配置 Cisco `RIPv2` 时为什么推荐加上 `no auto-summary`？",
            options: [
              "为了禁用所有接口",
              "关闭按主类网段（A/B/C 类）自动汇总，避免非连续子网路由学错或变黑洞",
              "把跳数上限提高到 1000",
              "自动开启 SSH"
            ],
            answer: 1,
            rightFeedback: "正确！RIPv2 支持 VLSM 无类子网掩码，关掉自动汇总才能精确通告 `/24`、`/26` 等明细子网。",
            wrongFeedback: "自动汇总会把 `10.0.1.0/24` 粗暴汇总成 `10.0.0.0/8`，在多子网环境很容易选路出错。"
          },
          practice: [
            "在 `show ip route` 中观察 `R` 前缀条目（管理距离 AD=120，度量值为跳数）。",
            "对比 RIPv1（广播、无掩码）与 RIPv2（组播 224.0.0.9、支持 VLSM）。"
          ]
        }
      ]
    },

    /* ══════════════ 07 ══════════════ */
    {
      id: "dhcp-nat",
      num: "07",
      moduleId: "pt-b",
      title: "DHCP 自动分配与 NAT/PAT",
      motto: "不再一台台手敲 IP——DHCP 自动发地址，NAT/PAT 让整个内网共享一个公网 IP 上网。",
      emblem: "DHCP / PAT",
      sublabs: [
        {
          id: "dhcp-pool",
          title: "DHCP 地址池与 DORA 四步包",
          stageTitle: "路由器变身 DHCP 服务器 · Discover → Offer → Request → ACK",
          badgeType: "Cisco 服务",
          funcName: "ip dhcp pool / excluded-address",
          fileName: "13_dhcp_server.cli",
          code: [
            "R1(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.10",
            "R1(config)# ip dhcp pool OFFICE",
            "R1(dhcp-config)# network 192.168.10.0 255.255.255.0",
            "R1(dhcp-config)# default-router 192.168.10.1",
            "R1(dhcp-config)# dns-server 8.8.8.8",
            "R1# show ip dhcp binding"
          ],
          skeletonCode: [
            "! TODO 1: 排除网关和服务器预留 IP (excluded-address)",
            "! TODO 2: 建立 DHCP pool OFFICE 配置网段、默认网关与 DNS"
          ],
          quiz: {
            q: "在 Packet Tracer 把 PC0 的 IP Configuration 切到 `DHCP` 模式时，PC 与 DHCP 服务器依次交互的四个报文（DORA）顺序是？",
            options: [
              "ACK → Offer → Request → Discover",
              "Discover → Offer → Request → ACK",
              "SYN → SYN-ACK → ACK → FIN",
              "Offer → Discover → ACK → Request"
            ],
            answer: 1,
            rightFeedback: "满分！口诀 DORA：PC 广播找服务器(Discover) → 服务器报价(Offer) → PC 确认选中(Request) → 服务器正式发租约(ACK)！",
            wrongFeedback: "按首字母记忆 D-O-R-A：Discover → Offer → Request → ACK。"
          },
          practice: [
            "记得用 `ip dhcp excluded-address` 把网关 IP 排除出去，否则 PC 会拿到与网关冲突的地址！",
            "如果 DHCP 服务器在另一个网段，需在网关子接口配置 `ip helper-address <服务器IP>` 做中继。"
          ]
        },
        {
          id: "nat-pat",
          title: "NAT / PAT 端口复用出海配置",
          stageTitle: "ip nat inside/outside + overload · show ip nat translations",
          badgeType: "Cisco 服务",
          funcName: "ip nat inside source list 1 int g0/1 overload",
          fileName: "14_nat_pat.cli",
          code: [
            "R1(config)# interface gigabitEthernet 0/0",
            "R1(config-if)# ip nat inside",
            "R1(config)# interface gigabitEthernet 0/1",
            "R1(config-if)# ip nat outside",
            "R1(config)# access-list 1 permit 192.168.10.0 0.0.0.255",
            "R1(config)# ip nat inside source list 1 interface g0/1 overload",
            "R1# show ip nat translations"
          ],
          skeletonCode: [
            "! TODO 1: 标定内网口 ip nat inside 与外网口 ip nat outside",
            "! TODO 2: 用 ACL 1 圈定私网并配置 overload 端口复用"
          ],
          quiz: {
            q: "配置思科 NAT 命令行时，末尾的关键字 `overload` 起什么作用？",
            options: [
              "让路由器 CPU 超频运行",
              "开启 PAT（端口复用），允许多个内网私网 IP 共享同一个公网接口 IP 上网",
              "关闭防火墙拦截",
              "只允许 1 台主机同时上网"
            ],
            answer: 1,
            rightFeedback: "正确！不加 `overload` 是静态/动态一对一 NAT；加上 `overload` 就是日常家用与企业最常用的多对一 PAT！",
            wrongFeedback: "提示：没有 `overload` 就无法用不同端口号区分多个内网设备。"
          },
          practice: [
            "PC0 ping 公网服务器后立即执行 `show ip nat translations` 观察 Inside local 与 Inside global 映射。",
            "务必检查 `ip nat inside` 与 `outside` 有没有标反——标反一个包都翻不出去！"
          ]
        }
      ]
    },

    /* ══════════════ 08 ══════════════ */
    {
      id: "acl-ssh",
      num: "08",
      moduleId: "pt-b",
      title: "访问控制 ACL 与 SSH 远程管理",
      motto: "只靠路由互通还不够安全——用 ACL 精确放行/拦截流量，用 SSH 加密替代明文 Telnet。",
      emblem: "ACL / SSH",
      sublabs: [
        {
          id: "acl-std-ext",
          title: "扩展 ACL 精确拦截 HTTP 放行 ICMP",
          stageTitle: "access-list 100 · 从上到下匹配，末尾隐含 deny any",
          badgeType: "Cisco 安全",
          funcName: "access-list 100 / ip access-group 100 in",
          fileName: "15_extended_acl.cli",
          code: [
            "! 目标: 禁止 PC0 访问 Server0 的 HTTP(80)，但放行其他流量",
            "R1(config)# access-list 100 deny tcp host 192.168.10.10 host 10.1.1.10 eq 80",
            "R1(config)# access-list 100 permit ip any any",
            "R1(config)# interface gigabitEthernet 0/0",
            "R1(config-if)# ip access-group 100 in",
            "R1# show access-lists"
          ],
          skeletonCode: [
            "! TODO 1: deny tcp host 192.168.10.10 host 10.1.1.10 eq 80",
            "! TODO 2: 记得补上 permit ip any any 避免隐式全拒绝!"
          ],
          quiz: {
            q: "配置 ACL 时如果只写了 `access-list 100 deny tcp ... eq 80` 并应用到接口，结果 PC0 连 ping Server0 也全部不通了，最常见的原因是？",
            options: [
              "ACL 把路由器电源关了",
              "每条 Cisco ACL 末尾都有一条隐藏的 `deny ip any any`，忘了手动加上 `permit ip any any` 放行其余流量",
              "ICMP 协议默认走 80 端口",
              "需要重启 PC 才生效"
            ],
            answer: 1,
            rightFeedback: "满分防坑！Cisco ACL 严格自上而下匹配，命中即止；如果全没命中，就会落进末尾看不见的隐式 `deny any`！",
            wrongFeedback: "记住铁律：ACL 末尾默认全部拒绝（Implicit Deny All）！"
          },
          practice: [
            "扩展 ACL 编号范围是 `100~199`，最佳实践是尽量应用在**离源地址最近**的接口 `in` 方向。",
            "执行 `show access-lists` 可以看到每条规则后面的 `(matches)` 命中计数器！"
          ]
        },
        {
          id: "ssh-mgmt",
          title: "配置 SSH 加密远程登录替代 Telnet",
          stageTitle: "生成 RSA 密钥 + 本地账号 + transport input ssh",
          badgeType: "Cisco 安全",
          funcName: "crypto key generate rsa / transport input ssh",
          fileName: "16_ssh_config.cli",
          code: [
            "R1(config)# hostname R1",
            "R1(config)# ip domain-name lab.local",
            "R1(config)# crypto key generate rsa",
            "R1(config)# username admin secret Cisco123!",
            "R1(config)# line vty 0 4",
            "R1(config-line)# login local",
            "R1(config-line)# transport input ssh",
            "PC0> ssh -l admin 192.168.10.1"
          ],
          skeletonCode: [
            "! TODO: 配 hostname + domain-name -> 生成 RSA 密钥 -> 建本地用户 -> VTY 仅允许 ssh"
          ],
          quiz: {
            q: "在 Cisco 路由器上生成 RSA 密钥（`crypto key generate rsa`）以启用 SSH 前，必须提前配置哪两项信息，否则 IOS 会提示无法生成？",
            options: [
              "DHCP 地址池和 NAT",
              "非默认的主机名（hostname）和域名（ip domain-name）",
              "OSPF 进程号",
              "VLAN 10 名称"
            ],
            answer: 1,
            rightFeedback: "完全正确！RSA 密钥对名称依赖 `<hostname>.<domain-name>`，两者缺一不可！",
            wrongFeedback: "提示：路由器默认叫 `Router` 且没有域名，生成 RSA 密钥前必须先设 `hostname` 和 `ip domain-name`。"
          },
          practice: [
            "把 `transport input ssh` 配好后，旧的明文 `telnet` 登录会被直接拒绝，安全性大幅提升。",
            "在 Packet Tracer 中打开 PC0 → Command Prompt，执行 `ssh -l admin 192.168.10.1` 实测远程管理。"
          ]
        }
      ]
    }
  ];
})(window.DSL);
