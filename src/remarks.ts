import type { Counts } from "./goals";
/** What the narrator knows about you. */
export type Life = Counts & { ripped: number; owned: number; team: number[]; cat: number; played: number; won: number; cash: number };

/** Said when one of these numbers goes up. Each line is said once, in order. */
export const EVENTS: Partial<Record<keyof Life, string[]>> = {
  sides: ["One side, clean. You can stop now, and call it a good day. You won't, will you?", "You finish a side, and there is another side. I find that either sad or beautiful.", "Someone folded that corner with great care. I only mention it.", "You're getting faster. I'm not sure that's the same as getting somewhere."],
  cookies: ["You looked away from your work, and it paid you. Remember that feeling.", "A golden cookie. It asked for nothing. Those are the good ones.", "Another cookie. You hear the bell now even when it isn't ringing, don't you?"],
  missed: ["There was a cookie. It waited for you. It's gone now, and that's fine.", "You missed another one. Everyone does. Most people don't have someone telling them about it.", "Gone. You'll think about that cookie longer than you had it."],
  jackpots: ["You trusted something red and angry, and it paid. Please don't learn anything from that."],
  storms: ["It's raining cookies. For once, don't think. Just reach."],
  frenzies: ["Ah. Now you're not ripping any more. Now it's only happening."],
  burnt: ["You burned it. It takes four seconds to do well, and five to ruin.", "Burned again. You were so close. You're always close, that's what makes it hurt."],
  perfect: ["Golden all around. Nobody will ever see it but you and me. It still counts."],
  beaten: ["He came to take, and he left with less. I think he needed that.", "Krampus again. You two should talk some day."],
  bosses: ["It was big, and now it's gone, and the present is still here. Most big things are like that.", "You won. I had something ready in case you lost. I'll keep it."],
  coal: ["That was coal. You'll get up. You're very good at getting up."],
  drops: ["Santa gave you something, and you didn't have to earn it. Can you live with that?"],
  sneezes: ["It sneezed on you. After everything you've done, that seems fair."],
  hops: ["It moved. You walk over and you start again. That's the whole trick, to most things."],
  cocoa: ["You were cruel for an hour, and then you brought cocoa. People are strange. I like them."],
  videos: ["You're inside a game, watching a phone. I won't say anything."],
  cat: ["You have a kitten now. It doesn't care how many layers are left. Learn from it."],
  broke: ["You have nothing now. That's not so bad. You had nothing when you started, and look."],
  snowman: ["A family of snowmen. They know about spring. They stand there smiling anyway."],
};

/** Quiet thoughts for when nothing is happening. The last one that is true and new gets said, so the ones about this moment come first. */
export const THOUGHTS: [when: (n: Life) => boolean, text: string][] = [
  // How far you are.
  [(n) => n.ripped > 15, "A million is a strange number. You can say it in a second, and then you have to live in it."],
  [(n) => n.ripped > 80, "It asked you to stop, and you smiled. I saw that."],
  [(n) => n.ripped > 250, "You could do anything tonight. You chose this. I think that says something good about you. I'm still working out what."],
  [(n) => n.ripped > 700, "If you ripped one layer every second, you'd be done in eleven days. You've clearly thought about this."],
  [(n) => n.ripped > 1500, "There's no wrong way to do this. There is a slow way, and you've found it, and it's lovely."],
  [(n) => n.ripped > 3000, "Somewhere there's a person who wrapped all this. They must have loved somebody very much. Or hated them."],
  [(n) => n.ripped > 6000, "You want to know what's inside. Of course you do. But right now it could still be anything, and soon it will only be one thing."],
  [(n) => n.ripped > 10_000 && n.ripped < 15_000, "One percent. Don't laugh. Most people never do one percent of anything."],
  [(n) => n.ripped > 16_000, "I had a present once with only one layer. I opened it in two seconds. I can't remember what it was."],
  [(n) => n.ripped > 24_000, "The number is going down, and you're feeling up. Somebody built it that way. I thought you'd want to know."],
  [(n) => n.ripped > 34_000, "Look behind you. Not for any reason. There's a whole garden there, and it's snowing."],
  [(n) => n.ripped > 46_000, "You keep buying bigger things to do the same thing. That isn't a criticism. That's most of history."],
  [(n) => n.ripped > 62_000, "Do you talk to it, when I'm not talking? I won't tell anyone."],
  [(n) => n.ripped > 82_000, "It's frightened of you, and it still makes jokes. I'd call that brave."],
  [(n) => n.ripped > 100_000 && n.ripped < 130_000, "One hundred thousand. When you began, you couldn't have pictured that. You still can't. You're just further inside it."],
  [(n) => n.ripped > 130_000, "Every layer you take off was the outside, once. It thought it was the important one."],
  [(n) => n.ripped > 170_000, "You could close this right now, and nothing bad would happen. The snow would stop falling, that's all."],
  [(n) => n.ripped > 215_000, "The snow keeps covering the paper, and you keep covering the snow. It's a nice conversation."],
  [(n) => n.ripped > 270_000, "I thought you'd be gone by now. I had a goodbye ready. It was quite moving."],
  [(n) => n.ripped > 330_000, "There's a word for doing the same thing again and again and expecting something new. The word is hope. I looked it up."],
  [(n) => n.ripped > 400_000, "It's smaller than it was. You did that. I'm not saying it to make you feel bad. I'm not saying it to make you feel good."],
  [(n) => n.ripped > 470_000 && n.ripped < 500_000, "Nearly half. The middle is the hardest part. The start is behind you, the end isn't there yet, and it's only you and the paper."],
  [(n) => n.ripped > 560_000, "From here, there's less left than you've already done. You can stop being brave now, and just be busy."],
  [(n) => n.ripped > 650_000, "You used to rip one at a time. Do you remember? You thought sixty was a lot."],
  [(n) => n.ripped > 740_000, "It's stopped asking you to go. I wonder if it's tired, or if it has got used to you."],
  [(n) => n.ripped > 820_000, "Soon you'll miss this. Not yet. But there'll be a last layer, and you'll slow down for it. Everybody does."],
  [(n) => n.ripped > 900_000, "Whatever is in there, please act surprised. It has worked very hard."],
  [(n) => n.ripped > 960_000, "Go gently now. You're nearly at the part that matters, and you've been holding a chainsaw for an hour."],
  // How long you have played.
  [(n) => n.played > 600 && n.played < 840, "Ten minutes. In ten minutes you could have called someone. I'm glad you're here, though."],
  [(n) => n.played > 1800 && n.played < 2300, "Half an hour. Are you sitting comfortably? Drop your shoulders. There. That's the only advice I have."],
  [(n) => n.played > 3600 && n.played < 4300, "One hour. I've run out of wise things to say. It's just the two of us now."],
  [(n) => n.won >= 40 && n.won < 50, "You have forty trophies. Nobody will ask to see them. I'd like to see them."],
  // Being good at strange things.
  [(n) => n.moon > 2, "You're looking at the moon. It has only one layer. Nobody has ever complained."],
  [(n) => n.pets > 6, "You have a million layers to rip, and you're petting a cat. I've never respected you more."],
  [(n) => n.sat > 40, "The fire is warm, the chair is soft, and the others are doing your work. This is how it starts."],
  [(n) => n.walked > 900, "You walk a lot, for someone whose work is all in one place."],
  [(n) => n.cash > 5000 && n.owned < 4, "You're saving your money. For what? It's Christmas Eve, and there's one shop, and it's you."],
  [(n) => n.cash > 60_000 && n.owned < 8, "You're rich now. You're still standing in the snow, pulling paper. I thought you should hear both."],
  [(n) => n.team[0] >= 1, "The elf makes a tiny sound when it rips. I think it's singing. Please don't ask it to stop."],
  [(n) => n.team[0] >= 6, "That's a lot of elves. At some point it stopped being help, and became a company."],
  [(n) => n.team[2] >= 1, "There's a polar bear working for you, and you've stopped noticing. That's what success does."],
  [(n) => n.by_elf + n.by_snowman + n.by_bear > n.ripped / 2 && n.ripped > 5000, "They've ripped more of it than you have now. You could leave, and it would still get done. How does that feel?"],
  [(n) => n.by_hands > 800, "You still use your hands. It's slower. You can feel it, though, can't you?"],
  // Standing still.
  [(n) => n.still > 25 && n.still < 60, "You've stopped. Good. Nothing here is in a hurry except you."],
  [(n) => n.still > 70, "Still here? So am I. We don't have to do anything."],
  [(n) => n.still > 110, "If you've gone to make tea, I'll just keep talking to the snow. The snow is a good listener."],
];
export const BACK = ["You came back. The present saw you first. It didn't say anything, it just sighed.", "Oh. It's you. I left everything exactly where you left it.", "Back again. You could have done anything else. That's the nicest thing about it."];

/** Seconds between two remarks: he answers quickly, but he thinks slowly. */
export const ANSWER = 14, THINK = 38;
/** The next thing to say, or nothing. `heard` holds the names of all lines you already heard. */
export function remark(now: Life, before: Life, quiet: number, heard: ReadonlySet<string>): { id: string; text: string } | undefined {
  if (quiet < ANSWER) return;
  for (const [key, list] of Object.entries(EVENTS) as [keyof Life, string[]][]) {
    if (!((now[key] as number) > (before[key] as number))) continue;
    const i = list.findIndex((_, k) => !heard.has(`${key}${k}`));
    if (i >= 0) return { id: `${key}${i}`, text: list[i] };
  }
  if (quiet < THINK) return;
  const i = THOUGHTS.findLastIndex(([when], k) => !heard.has(`t${k}`) && when(now));
  if (i >= 0) return { id: `t${i}`, text: THOUGHTS[i][1] };
}
