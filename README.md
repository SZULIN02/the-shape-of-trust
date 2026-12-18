# 信任的形状 · 第六手

**[在线游玩](https://szulin02.github.io/the-shape-of-trust/)**　·　[角色与公式](experiments/sandbox/角色表与完整公式.md)　·　[学习算法复核](game/学习算法复核.md)　·　[素材与许可](game/素材与许可.md)

两个人连续五手做出了完全相同的选择。一个人按自己的节奏出牌，另一个人一直在回应你。你会怎样走出第六手？

《信任的形状》是一个中文互动博弈实验，独立改编自 Nicky Case 的 [The Evolution of Trust](https://github.com/ncase/trust)。本仓库收录 V3.2 七章回归版和一组能复算的设计实验。中文角色名沿用 [DCCXI 译本](https://github.com/dccxi/trust-zh-CN)。

## 从哪里开始

- 第一次玩，跟着复读鸭投币。双方同时决定。给出一枚会让对方得到三枚，互给时每人净得两枚。
- 想做实验，点底栏第六个圆点。轮盘里的 25 个人各自面对另外 24 人。试试只改一项，例如把每对的相遇长度从 10 手改到 50 手。
- 想看紫书帽的判断，点「更多角色 → 学习算法 → 公式与反例」。在两局相同的前五手里，只改第五手，看谁会改变。
- 想离线玩，保存根目录的 `index.html`，用桌面浏览器打开即可。音乐在首次交互后播放。论文链接需要联网。

## [创作档案 · 一枚硬币改得了什么？](docs/README.md)

从复读鸭的漏洞出发，为什么做到 V5 又退回七章？[历代版本演变](docs/03-历代版本演变.md) · [学习算法的诞生](docs/05-学习算法的诞生.md) · [从 V5 退回 V3.2 的原因](docs/06-从V5退回V3.2的原因.md) · [创作者后记](docs/08-创作者后记.md)

## 哪些尝试留下来了

| 文件 | 可复查的问题 |
| --- | --- |
| [早期策略](game/tests/v3-before-learner.js) 和 [新旧对照](game/学习者复测.md) | 为什么把时间花在试三种打法上，会让学习者在短局里被淘汰？ |
| [轮盘记录](experiments/sandbox/) | 换随机种子后，占满全场和互给率还会一起变化吗？ |
| [逐手核算](game/tests/verifyLearner.cjs) | 闭合的历史记录足以重算每个决定吗？ |
| [换对手](game/tests/generalization.csv) 和 [换阵容](game/tests/population.csv) | 交替判断会帮忙，还是破坏合作？单场得分和演化结果有何区别？ |
| [未采用的分档投入与四人实验](experiments/stakes/) | 当合作能拆成四份，玩家还看得清对方在回应谁吗？ |

算法的阈值是游戏设定。实验反映特定模型中的结果，无法据此判定现实中的动机。群像结尾表达创作愿望，真实模拟记录可在轮盘的「本届记录」中查看。

## 本地复算

使用 Node.js 运行。试玩无需构建。浏览器测试另需 Playwright 与 Microsoft Edge。更多说明见 [试玩说明](game/试玩说明.md)。

```sh
node experiments/stakes/verify.cjs
cd game
node 构建.cjs
node tests/test-v3-rules.cjs
node tests/media.cjs
node tests/verifyLearner.cjs
node tests/generalization.cjs
node tests/population.cjs
```

根目录 `index.html` 与 `game/离线即玩.html` 在发布时逐字节相同。重新构建后如需同步网页，请将生成的单文件复制到仓库根目录并改名为 `index.html`。GitHub Pages 的发布源是 main 分支根目录。

## 致谢与权利

感谢 Nicky Case、DCCXI、Komiku、站酷快乐体项目和开源库作者。详见 [权利说明](RIGHTS.md) 和 [第三方声明](game/THIRD-PARTY-NOTICES.txt)。本作由独立作者与 AI 工具协作完成，未经原作者背书。
