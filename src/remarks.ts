import type { Counts } from "./goals";
import { HELPERS, type Helper } from "./rules";
/** What the narrator knows about you. */
export type Life = Counts & { ripped: number; owned: number; levels: number[]; team: number[]; train: number[]; stands: number[]; cat: number; played: number; won: number; cash: number };

const crew = (n: Life, id: Helper["id"]) => n.team[HELPERS.findIndex((h) => h.id === id)];

/** Said when one of these numbers goes up. Each line is said once, in order. */
export const EVENTS: Partial<Record<keyof Life, string[]>> = {
  sides: ["One side, clean. You can stop now, and call it a good day. You won't, will you?", "You finish a side, and there is another side. I find that either sad or beautiful.", "Someone folded that corner with great care. I only mention it.", "You're getting faster. I'm not sure that's the same as getting somewhere.", "A whole side. It took you a moment. I've seen glaciers with more ambition.", "Another side. My grandmother rips faster, and she's a painting.", "Another side. You didn't even look at it. It had little reindeer on it.", "Side after side after side. If you say it often enough, it stops being a word."],
  cookies: ["You looked away from your work, and it paid you. Remember that feeling.", "A golden cookie. It asked for nothing. Those are the good ones.", "Another cookie. You hear the bell now even when it isn't ringing, don't you?", "You caught it. A cookie. Hanging in the air. Not moving. Well done, hunter.", "You run for cookies like that, but you walk to the present. Interesting.", "Another cookie. At this point I think they're coming for you.", "You took it out of the air like a frog. A rich frog."],
  missed: ["There was a cookie. It waited for you. It's gone now, and that's fine.", "You missed another one. Everyone does. Most people don't have someone telling them about it.", "Gone. You'll think about that cookie longer than you had it.", "It was gold. It was glowing. It rang a bell. And you missed it. I'm not angry, I'm taking notes.", "Missed again. The cookie was the size of your head. That's how I know it's big.", "You know the big shiny thing was the good thing, yes? Just checking.", "There it goes. I waved for you."],
  jackpots: ["You trusted something red and angry, and it paid. Please don't learn anything from that.", "The red one paid again. This is how habits start."],
  storms: ["It's raining cookies. For once, don't think. Just reach."],
  frenzies: ["Ah. Now you're not ripping any more. Now it's only happening."],
  burnt: ["You burned it. It takes four seconds to do well, and five to ruin.", "Burned again. You were so close. You're always close, that's what makes it hurt.", "You've now burned so many that the fire has asked for a different player.", "Black on the outside, cold on the inside. I've worked for people like that."],
  perfect: ["Golden all around. Nobody will ever see it but you and me. It still counts.", "Perfect again. You have a gift. It's a very small gift."],
  beaten: ["He came to take, and he left with less. I think he needed that.", "Krampus again. You two should talk some day.", "You hit a small goat until money came out. That's on your record now.", "He ran away. He dropped his bag. He'll have to explain that at home."],
  bosses: ["It was big, and now it's gone, and the present is still here. Most big things are like that.", "You won. I had something ready in case you lost. I'll keep it.", "You beat him! I had already written your apology. I'll change the name on it.", "Another one down. Word gets around, you know. They talk about you at the places where they talk.", "He fell over, and money came out. I'm trying not to see a pattern in your life."],
  coal: ["That was coal. You'll get up. You're very good at getting up.", "It had a red ring. The red ring said: coal lands here. You read it, and you stayed.", "Hit again. You dodge like a wardrobe.", "The coal isn't even aiming any more. It just trusts you."],
  drops: ["Santa gave you something, and you didn't have to earn it. Can you live with that?", "He flew over a whole planet, and he stopped here. Don't make it awkward."],
  sneezes: ["It sneezed on you. After everything you've done, that seems fair.", "Sneezed on again. You're standing in front of a nose the size of a door. Think about it."],
  hops: ["It moved. You walk over and you start again. That's the whole trick, to most things."],
  cocoa: ["You were cruel for an hour, and then you brought cocoa. People are strange. I like them.", "More cocoa. You hurt it and you feed it. It's not healthy, but it's warm."],
  videos: ["You're inside a game, watching a phone. I won't say anything.", "Your elves are working in the cold, and you're watching a cat fall off a table. Leadership."],
  cat: ["You have a kitten now. It doesn't care how many layers are left. Learn from it."],
  broke: ["You have nothing now. That's not so bad. You had nothing when you started, and look.", "Zero dollars. You buy like someone who has never met tomorrow."],
  poor: ["You can't afford that. You clicked it anyway. That's how my nephew bought a boat.", "Still no money. The button didn't get cheaper because you believe in it.", "Clicking harder doesn't make you richer. I tried it too, in the eighties."],
  fled: ["He got away with your money. He walked. Slowly. I could see him the whole time.", "You lost again. To something made of snow. In winter, fine, but still.", "He took your money and he waved. You waved back. Why did you wave back?"],
  snowman: ["A family of snowmen. They know about spring. They stand there smiling anyway."],
  won: ["A trophy. For that. When I was young, we got a potato, and we had to give it back.", "Another trophy. They give you money now, so I can't even make fun of it. I'll find a way.", "A trophy, again. At this point they're just being polite.", "You're collecting trophies like they'll keep you warm. They won't. Buy a chair.", "One more. Your mother would be so proud, if you ever called her.", "I'd clap, but I'm holding a cup. It's empty. I'm just holding it.", "That's a real achievement. No, sorry. That's an achievement.", "Another one! I told my friends about you. They asked me to stop."],
  robbed: ["He hit you, and your money fell out. That's not how pockets should work.", "That cost you. He's keeping it, too. Beat him, and you get it all back.", "Hit again. Move your feet. They're under you. I checked.", "You're paying him to hit you. There are clubs for that.", "Your wallet has asked to be moved to another person.", "Step back when he lifts his arm. I shouldn't have to say this. You're a grown-up. I hope."],
  bulk: ["Ten at once. You didn't even read what it was.", "You bought a pile. Not a thing. A pile. The shop had to sit down.", "You used to think about every dollar. I miss that person. They were poor, but they thought."],
  pets: ["You petted the cat. That's the first thing tonight I fully understand."],
  sat: ["You sat down. Look at that. The world didn't end. The world didn't even notice."],
  shopped: ["You opened the shop. You're only looking. Everybody is only looking."],
  special: ["That was the shiny paper. Somebody paid extra for that. You were very quick with it.", "Shiny paper again. You go for it like a magpie with a mortgage."],
  rain: ["Money is falling from the sky, and you're standing with your hands closed. Open them."],
  red: ["A red cookie. It was red. Red is a kind of message."],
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
  [(n) => crew(n, "elf") >= 1, "The elf makes a tiny sound when it rips. I think it's singing. Please don't ask it to stop."],
  [(n) => crew(n, "elf") >= 6, "That's a lot of elves. At some point it stopped being help, and became a company."],
  [(n) => crew(n, "bear") >= 1, "There's a polar bear working for you, and you've stopped noticing. That's what success does."],
  [(n) => HELPERS.reduce((sum, h) => sum + n[`by_${h.id}`], 0) > n.ripped / 2 && n.ripped > 5000, "They've ripped more of it than you have now. You could leave, and it would still get done. How does that feel?"],
  [(n) => n.by_hands > 800, "You still use your hands. It's slower. You can feel it, though, can't you?"],
  // Standing still.
  [(n) => n.still > 25 && n.still < 60, "You've stopped. Good. Nothing here is in a hurry except you."],
  [(n) => n.still > 70, "Still here? So am I. We don't have to do anything."],
  [(n) => n.still > 110, "If you've gone to make tea, I'll just keep talking to the snow. The snow is a good listener."],
  // Friendly insults about what you do. New lines go at the end, because recordings are named by their place in this list.
  [(n) => n.ripped > 40 && n.ripped < 900, "You're ripping paper with your fingers, one million times. There's a shop. It's on P. I'm not judging. I am, a little."],
  [(n) => n.air > 12, "You keep pulling at the air. The present is the big square thing. With the face."],
  [(n) => n.air > 60, "Sixty times you've hit nothing. The nothing is starting to look tired."],
  [(n) => n.far > 15, "You're too far away. Your arms are not that long. Look at them. Look at your arms."],
  [(n) => n.bought > 12, "You bought something, looked at the price of the next one, and laughed. Then you bought it. I watched it happen."],
  [(n) => n.bought > 60, "Sixty things. You came here to open one present, and now you run a company. Classic you."],
  [(n) => n.bought > 200, "Two hundred things you've bought. None of them for anybody else. On Christmas."],
  [(n) => n.bought > 500, "Five hundred. The shop has named a chair after you. It isn't a good chair."],
  [(n) => n.stands[0] > 0, "A cocoa stand. In a garden with one customer, and he's the owner. Bold."],
  [(n) => n.stands[1] > 4, "You sell the paper you rip off. To the people who wrapped it. That's either genius, or a crime."],
  [(n) => n.stands[4] > 0, "You opened a school for snowmen. They'll graduate, and then it'll be April. You monster."],
  [(n) => n.stands[5] > 0, "A hotel made of gingerbread. In the rain it's a soup. Did you ask anybody? No. You never do."],
  [(n) => n.stands[9] > 0, "You opened an office for wishes, and you put it on hold music. I'm almost impressed. Almost."],
  [(n) => n.train[0] > 9, "Your elves have been to school longer than you have. They talk about it when you're not here."],
  [(n) => n.levels[0] > 14, "You paid good money to make your hands stronger. There's a chainsaw right there. It's crying."],
  [(n) => n.owned > 3 && n.by_hands > n.ripped / 3 && n.ripped > 2000, "You own a chainsaw, and you use your hands. I've met spoons with more sense."],
  [(n) => n.shots > 400 && n.owned > 5, "Four hundred shots. The present is twelve metres wide. I'm glad you hit it, I'd have had questions."],
  [(n) => n.by_train > 0, "You drove a train into a present. Say that sentence to a doctor, and see what he writes down."],
  [(n) => n.by_sleigh > 0, "You throw Santa at the present. Santa! He knows where you live. That's his whole job."],
  [(n) => n.hops > 4 && n.ripped > 9000, "It jumped away from you again. A box did. It has no legs, and it's winning."],
  [(n) => n.cash > 1e7, "Ten million dollars, and you're still in the same gloves. Rich people are strange."],
  [(n) => n.cash > 1e9, "You're a billionaire. You could pay someone to open it. You could pay a country. And you're out here, sweating."],
  [(n) => n.walked > 4000, "Four kilometres, in circles, around a box. Even the kitten thinks it's odd, and it chases its own bottom."],
  [(n) => n.still > 45 && n.still < 70, "You've stopped moving. Are you thinking? Don't strain anything."],
  [(n) => n.still > 90 && n.still < 110, "I've seen the snowman do more than this. He's a snowman."],
  [(n) => n.ripped > 120_000, "The paper is thicker down here. They knew you were coming. They wrapped it angry."],
  [(n) => n.ripped > 300_000, "Three hundred thousand layers. You could have learned the piano. You'd be bad, but you'd have learned it."],
  [(n) => n.ripped > 600_000, "Six hundred thousand. There's no word for a person like you. There's a few, but they told me to be nice."],
  [(n) => n.ripped > 780_000, "You know it's probably socks. All this, and it's socks. I'd laugh so hard."],
  [(n) => n.ripped > 930_000, "Nearly there. Don't get proud. You did have a bear."],
  [(n) => n.played > 2700 && n.played < 3300, "Forty-five minutes. A normal person opens a present in ten seconds. I'm just putting that here."],
  // About the magic helpers, and more small things.
  [(n) => crew(n, "flyer") > 2, "Three pairs of flying scissors. Don't run. That's the rule with scissors, and for once it's about you."],
  [(n) => crew(n, "ginger") > 1, "The gingerbread men have started to look at each other. One of them smells better. It's getting tense."],
  [(n) => crew(n, "owl") > 0 && n.played > 900, "The owl looks at you when you're not looking. I know, because I'm looking at the owl."],
  [(n) => crew(n, "robot") > 0 && n.still > 20, "The robot hasn't stopped once. I asked if it was tired. It asked me what tired was. We both went quiet."],
  [(n) => crew(n, "ghost") > 0, "The ghost told me how he died. It was wrapping paper. I didn't know where to look."],
  [(n) => crew(n, "gnome") > 0, "The wizard gave you a prophecy. He said, you'll open it. I said, we know. He charged me."],
  [(n) => crew(n, "dragon") > 0, "The dragon sneezed, and a side was gone. Everybody clapped. Nobody's going to teach him, are they?"],
  [(n) => crew(n, "yeti") > 0, "The yeti cried a little today. He said it's his first Christmas with people. You should know that."],
  [(n) => n.team.filter((x) => x > 0).length > 5, "An elf, a snowman, a broom. You're one donkey away from a very strange nativity."],
  [(n) => n.team.reduce((a, b) => a + b, 0) > 20, "You have more than twenty workers, and no toilet. I counted. I looked everywhere."],
  [(n) => n.robbed > 6, "You've been hit so often that he thinks it's a handshake."],
  [(n) => n.bulk > 4, "You buy by the hundred now. Somewhere, your first dollar is telling this story to its children."],
  [(n) => n.sides > 60, "Do you ever wonder who's going to clean this up? No? I thought I'd ask."],
  [(n) => n.cookies > 25, "You've eaten twenty-five golden cookies. They're metal. I wanted to see how long it would take you."],
  [(n) => n.pets > 20, "The cat has forgotten everybody else. It's only you now. That's a lot to carry. It's four kilos."],
  [(n) => n.shots > 1500, "Fifteen hundred shots. If you'd thrown letters, you'd have written to everyone you know. Twice."],
  [(n) => n.played > 1200 && n.played < 1500, "Twenty minutes. That's how long a proper nap takes. You had options."],
  [(n) => n.played > 5400, "An hour and a half. I've started to know your breathing. That's not a threat. It's just what happened."],
  [(n) => n.ripped > 2200 && n.ripped < 9000, "Listen for a moment. Under the ripping. It's quiet there, isn't it? Right. Carry on."],
  [(n) => n.ripped > 12_000, "I tried to count along with you. I fell asleep at four hundred. It was the best sleep in years."],
  [(n) => n.ripped > 52_000, "You know what's between two layers of paper? Nothing. You've got fifty thousand nothings now. Collect them all."],
  [(n) => n.ripped > 200_000, "There's a version of you that went to bed. They're fine. They're a little bored."],
  [(n) => n.ripped > 440_000, "A present is a promise with tape on it. You're very bad at tape."],
  [(n) => n.ripped > 700_000, "Everyone asks what's inside. Nobody asks how the box is. How are you, box? It didn't answer. You see?"],
];
export const BACK = ["You came back. The present saw you first. It didn't say anything, it just sighed.", "Oh. It's you. I left everything exactly where you left it.", "Back again. You could have done anything else. That's the nicest thing about it.", "You left. The elves cried. I said you'd be back, because you have nothing else on. And I was right.", "You again. The snow filled in your footprints. I asked it not to.", "Welcome back. Nothing got better while you were away. Nothing got worse. That's the best I can do."];

/** Seconds between two remarks: he answers quickly, and never stays quiet for long. */
export const ANSWER = 6, THINK = 17;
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
