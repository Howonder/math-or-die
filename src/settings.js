// enabledLevels 是唯一生效的等级清单，例如 [1,3,6,10]。至少保留一项。
// count 笔记本数 3/5/7；默认第九题优先使用 10 级；limit 恐怖模式前每题秒数，chaseLimit 恐怖模式后每题秒数，0 表示不限时；voice true/false
// mode 选 book、stage、time、continuous 或用 + 组合。interval 为间隔秒数，burst 为混合时连续题数。
// 改动外部题库后可递增 bankVersion，优先加载新题库。
window.questionDefaults = {
 // true 开启防截屏，false 关闭。更改后请重启游戏。
 photoShield:false, captureProtection:true, escPause:false, noClip:true, noKeys:false, generate:true,
 enabledLevels: [1,2,3,4,5,6,7,8,9,10,11,12], count: 7, level: 12, limit: 45, chaseLimit: 0, voice: true,
 mode: "book", interval: 22, burst: 2, bankVersion: "170"
};
