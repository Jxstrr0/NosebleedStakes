// What each look is: how the face moves, and the words for it. The words show up after a hand
// and in your notes, never at the moment itself, so you have to watch the face.
export const LOOKS = {
  charm:  { does: 'turned on the charm', name: 'Turns on the charm', pose: { smile: 1, teeth: 1, brow: .7, squint: .25, roll: -.07 } },
  still:  { does: 'went stony', name: 'Goes stony', pose: { pitch: .34, ey: -.5, squint: .75, press: 1, browIn: .55 }, frozen: true },
  chips:  { does: 'glanced at the chips', name: 'Glances at the chips', pose: { pitch: .5, yaw: -.3, ex: -.7, ey: 1.3, brow: .2 } },
  away:   { does: 'looked away', name: 'Looks away', pose: { yaw: .46, ex: 1.05, pitch: .02, ey: 0, roll: .05 } },
  up:     { does: 'looked up', name: 'Looks up', pose: { pitch: -.42, ey: -1.5, brow: .9, lid: -.1, roll: .06 } },
  worry:  { does: 'looked worried', name: 'Looks worried', pose: { browIn: -1.3, brow: .8, open: .25, smile: -.9, sweat: 1 } },
  stare:  { does: 'stared at you', name: 'Stares at you', pose: { wide: 1, brow: 1.3, ey: 0, pitch: 0, ex: 0 }, frozen: true },
  closed: { does: 'closed both eyes', name: 'Closes both eyes', pose: { lid: 1, pitch: .36, brow: .5, press: .5 } },
};

// Who is who in people.js, and how they talk. {} is filled in by the game. `hot` is what they say when they lose their temper.
export const VOICES = {
  dealer: { drawn: 'dealer', they: 'they', their: 'their', them: 'them' }, // deals the side games, and never plays poker
  dominic: { drawn: 'bigshot', they: 'he', their: 'his', them: 'him', hello: 'The cleaner? Sit, sit. This will be fun.', win: ['Pay the man. Oh wait, that’s me.', 'You’ll get used to it.'], lose: ['Fine. Enjoy it.', 'Beginner’s luck.'], show: 'Look at that. Nothing!', know: 'You’ve emptied his ashtray for years.' },
  renata: { drawn: 'careful', they: 'she', their: 'her', them: 'her', hello: 'I don’t gamble. I wait.', win: ['As expected.', 'Patience.'], lose: ['Noted.', 'That one was yours.'], know: 'You’ve wiped down her corner a thousand times.' },
  terry: { drawn: 'drunk', they: 'he', their: 'his', them: 'him', hello: 'I’ll have whatever you’re having.', win: ['Learned that from you.', 'Ha! Did I do it right?'], lose: ['Good one. I’m stealing that.', 'Again, again.'], show: 'Had nothing. Like you, right?', know: 'You’ve called him more cabs than you can count.' },
  ambrose: { drawn: 'mentor', they: 'he', their: 'his', them: 'him', hello: 'I wondered when you’d put the mop down.', win: ['I’ve been watching you all night.', 'You told me what to do.'], lose: ['Better.', 'Now you’re playing.'], know: 'He holds a fake look a little too long.',
    habits: { honest: 'You only bet when you have it.', folds: 'You let go too easily.', wild: 'Nobody has it every time.', quiet: 'So quiet. When you bet, I’ll believe you.' } },
  dot: { drawn: 'coats', they: 'she', their: 'her', them: 'her', hello: 'Oh good, somebody new to look at.', win: ['Well, I had to see it!', 'Would you look at that.'], lose: ['Worth it to see them.', 'Oh, those are lovely.'], know: 'She’s hung up your jacket every night since you started.' },
  marcel: { drawn: 'cook', they: 'he', their: 'his', them: 'him', hello: 'Kitchen’s closed. Deal.', win: ['Order up.', 'That’s how it’s done.'], lose: ['Unbelievable.', 'With THAT?'], show: 'I had garbage! Garbage!', hot: 'Again. Deal. Now.', know: 'You’ve swept up a lot of his broken plates.' },
  odette: { drawn: 'allin', they: 'she', their: 'her', them: 'her', hello: 'I don’t do small.', win: ['All of it, please.', 'You could have said no.'], lose: ['Easy come.', 'Good. I was getting bored.'], show: 'Nothing at all. Wasn’t it fun?', know: 'You’ve seen her leave with everything, and with nothing.' },
  penny: { drawn: 'collector', they: 'he', their: 'his', them: 'him', hello: 'Take your time. I do.', win: ['I was hoping you’d bet.', 'Thank you. That’s the exact amount.'], lose: ['I’ll make a note of it.', 'It comes around.'], know: 'He counts his change twice. You’ve watched him do it.' },
  lorne: { drawn: 'farmer', they: 'he', their: 'his', them: 'him', hello: 'Evening. No rush, crop’s in.', win: ['Well, how about that.', 'Turned out all right.'], lose: ['There’s always next year.', 'Yep. Fair enough.'], know: 'He stacks the chairs for you on his way out, every time.' },
  tanner: { drawn: 'rigger', they: 'he', their: 'his', them: 'him', hello: 'Two weeks on, one week off. Let’s go, bud.', win: ['Oh, that’s beauty.', 'Next round’s on me.'], lose: ['Ah, whatever. Payday’s Friday.', 'Good on ya, bud.'], show: 'Had nothing, bud. Not a thing.', know: 'He tips you a twenty and calls you bud.' },
  cal: { drawn: 'roller', they: 'he', their: 'his', them: 'him', hello: 'Evening, all. Who’s taking my money?', win: ['Well, that’ll cover the hotel.', 'Don’t spend it all, I might want it back.'], lose: ['Plenty more where that came from.', 'Worth every penny.'], show: 'Not a thing! You should’ve seen your face.', know: 'You heard about him from the night clerk.' },
};
