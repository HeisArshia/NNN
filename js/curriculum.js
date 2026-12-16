const CAMPAIGN_START = new Date(2026, 11, 15); // Dec 15, 2026

function getDayDateInfo(dayNumber) {
  const d = new Date(CAMPAIGN_START);
  d.setDate(CAMPAIGN_START.getDate() + (dayNumber - 1));
  return {
    dateObj: d,
    shortDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    fullDate: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
  };
}

function getCalendarDayIndex() {
  const now = new Date();
  const nowMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.floor((nowMid - new Date(2026, 11, 15)) / 86400000) + 1;
  return Math.min(33, Math.max(1, diff));
}

const STAGES = [
  { from: 1, to: 11, name: 'Stage 1 · Detox and friction' },
  { from: 12, to: 22, name: 'Stage 2 · Rewire' },
  { from: 23, to: 33, name: 'Stage 3 · Identity' }
];

// icon, title, line, move (correct), bad (two wrong choices), task
const TOPICS = [
  { icon: '📱', title: 'Friction First', line: 'Make the habit harder and your brain calms down.', move: 'Charge it across the room', bad: ['Bargain with the urge', 'Check it once, just to see'], task: 'Charge your phone outside the bedroom tonight and delete one app you use to trigger yourself.' },
  { icon: '⏱️', title: 'The 5-Second Cue', line: 'Every urge starts with a cue. Act inside five seconds and it never builds.', move: 'Stand up and leave the room', bad: ['Stay put and wait to see', 'Scroll until it feels safe'], task: 'Name your #1 trigger spot. The moment you feel pulled there, stand up and walk out.' },
  { icon: '🌊', title: 'Ride the Wave', line: 'Urges crest and fade, usually inside three minutes.', move: 'Breathe for 60 seconds and wait', bad: ['Give in, it is only once', 'Argue with the urge for an hour'], task: 'Run one 60-second reset in the Shield tab today, even if you feel fine.' },
  { icon: '🍽️', title: 'The HALT Check', line: 'Hungry, angry, lonely, tired. Urges hide inside all four.', move: 'Eat, drink water or sleep first', bad: ['Push through exhausted', 'Skip dinner and stay up late'], task: 'Eat real meals, drink 2 litres of water and be in bed on time tonight.' },
  { icon: '🚫', title: 'No Peeking', line: '"Just a look" is how a clean streak ends. The line has to be clean.', move: 'Close the tab and block the site', bad: ['Open private mode to check', 'Look at something "almost" fine'], task: 'Turn on a site blocker or safe-search lock on every device you own.' },
  { icon: '🚿', title: 'Cold Reset', line: 'A hard physical shock breaks the loop and lifts your mood.', move: 'Take a cold shower or splash your face', bad: ['Lie down and ruminate', 'Take a long, hot, idle shower'], task: 'End your shower with 30 seconds of cold water today.' },
  { icon: '💪', title: 'Train Hard', line: 'Strength training turns restless drive into real progress.', move: 'Do 25 push-ups right now', bad: ['Wait for motivation', 'Promise to train tomorrow'], task: 'Complete a workout of at least 25 minutes today.' },
  { icon: '🔥', title: 'Spend the Energy', line: 'Surplus drive needs a target, or it finds its old one.', move: 'Work on a skill for 25 minutes', bad: ['Stare at a feed', 'Wait and see what happens'], task: 'Do one 25-minute deep work block on a skill, side project or study with your phone away.' },
  { icon: '🧹', title: 'Feed Hygiene', line: 'Endless feeds teach your brain to chase cheap novelty.', move: 'Unfollow what pulls you in', bad: ['Keep them and use willpower', 'Mute them but keep checking'], task: 'Unfollow or block five accounts that make you want to look.' },
  { icon: '🚶', title: 'Sit With Boredom', line: 'Learning to be bored builds calm, quiet self-command.', move: 'Take a walk with no phone', bad: ['Reach for the phone at once', 'Fill every gap with noise'], task: 'Walk for 15 minutes outside with no headphones and no phone.' },
  { icon: '🌙', title: 'The Evening Fortress', line: 'Willpower is lowest late at night. Set the rules earlier.', move: 'Phone out of the bedroom by 10pm', bad: ['Take it to bed "for the alarm"', 'Decide again at midnight'], task: 'Set a 10pm wind-down alarm. Phone and laptop stay out of the bed tonight.' },
  /* Stage 2 · Rewire (days 12-22) */
  { icon: '🧠', title: 'Name the Loop', line: 'Cue, craving, action, payoff. Spot the loop and you can cut it.', move: 'Write the cue, then change the action', bad: ['Hope the loop breaks itself', 'Blame yourself and move on'], task: 'Write your loop: cue, craving, action, payoff. Circle the cue you will cut first.' },
  { icon: '🔄', title: 'Swap It Out', line: 'Habits do not vanish. They get replaced.', move: 'Pick a replacement action for each trigger', bad: ['Ban the habit and leave a gap', 'Replace it with another screen'], task: 'Choose one replacement action for your top trigger and use it the next time it hits.' },
  { icon: '📵', title: 'Gray Mode', line: 'A dull screen gives your brain less to chase.', move: 'Switch the phone to grayscale', bad: ['Max the brightness to stay alert', 'Add more apps to stay entertained'], task: 'Turn on grayscale for your phone this evening and leave it on overnight.' },
  { icon: '🎧', title: 'Fill the Gaps', line: 'Fill the empty minutes before they fill themselves.', move: 'Queue a book, podcast or call for downtime', bad: ['Leave downtime empty', 'Plan to improvise when it hits'], task: 'Line up three things for any 10-minute gap: a book, a playlist, a person to call.' },
  { icon: '🧘', title: 'Urge Surfing', line: 'Watch the urge like weather. Notice it, name it, let it pass.', move: 'Name the urge out loud and watch it', bad: ['Fight it with everything you have', 'Pretend it is not there'], task: 'When an urge hits, say "this is an urge", rate it 1 to 10, then rate it again two minutes later.' },
  { icon: '⏰', title: 'Wake-Up Anchor', line: 'How you start the morning decides how the night goes.', move: 'Get up at a fixed time with no snooze', bad: ['Snooze until you have to rush', 'Scroll in bed for ten minutes'], task: 'Set one wake time. Stand up on the first alarm and open the curtains.' },
  { icon: '🤝', title: 'Tell Someone', line: 'Secrets feed urges. A witness weakens them.', move: 'Tell one trusted person your 33-day goal', bad: ['Keep it hidden so nobody judges', 'Wait until you have a long streak'], task: 'Text one trusted friend that you are on a 33-day reset and ask for a weekly check-in.' },
  { icon: '🗣️', title: 'Talk Back', line: 'The voice that says "just once" is lying. Answer it.', move: 'Answer the thought with a fact', bad: ['Agree and negotiate with it', 'Ignore it and hope it quiets'], task: 'Write the three lies your urge tells you and a true reply to each.' },
  { icon: '📚', title: 'Feed the Mind', line: 'Put better input in and the old pull gets weaker.', move: 'Read 20 pages of something useful', bad: ['Re-watch something easy', 'Browse for something to read'], task: 'Read 20 pages of a book you chose on purpose, with no screens nearby.' },
  { icon: '🏃', title: 'Cardio Burn', line: 'A hard run clears the head for hours.', move: 'Run or brisk-walk for 20 minutes', bad: ['Wait until you feel like it', 'Do five easy minutes and stop'], task: 'Do 20 minutes of running, cycling or brisk walking before dinner.' },
  { icon: '📋', title: 'Weekly Review', line: 'Review what is working. Keep it and drop what is not.', move: 'Review your week and keep what works', bad: ['Ignore the data', 'Change everything at once'], task: 'Look at your Progress tab. Pick one habit to keep and one to fix.' },
  /* Stage 3 · Identity (days 23-33) */
  { icon: '🪞', title: 'Who You Are', line: 'Stop saying "I am trying". Start saying "I am someone who".', move: 'Write your identity in one sentence', bad: ['Wait until you feel different', 'Keep saying you are trying'], task: 'Write one sentence starting "I am a man who" and put it where you see it daily.' },
  { icon: '🎯', title: 'Pick a Mission', line: 'Drive needs a direction, or it drifts back.', move: 'Pick one goal for the next 90 days', bad: ['Chase five goals at once', 'Wait for the perfect goal'], task: 'Write one 90-day goal and its first step, then do the step.' },
  { icon: '🧭', title: 'Mentor Mode', line: 'Find someone ahead of you and learn how they live.', move: 'Ask a man you respect for advice', bad: ['Assume you must figure it out alone', 'Compare yourself to him online'], task: 'Message a man you respect and ask how he stays disciplined.' },
  { icon: '💰', title: 'Pay Yourself', line: 'Every urge beaten is a deposit. Count it.', move: 'Track your wins as well as your slips', bad: ['Count only your slips', 'Assume you will remember the wins'], task: 'Open Progress, read your urges beaten and write one thing you have gained so far.' },
  { icon: '🛠️', title: 'Build Something', line: 'Making something real beats consuming something fake.', move: 'Finish one small project today', bad: ['Plan it forever', 'Research without starting'], task: 'Build, write or fix one real thing and finish it today.' },
  { icon: '🧊', title: 'Hard Thing First', line: 'Doing the hard thing on purpose trains self-command.', move: 'Do the most dreaded task first', bad: ['Save it for later', 'Do easy tasks and call it a day'], task: 'Do your most dreaded task before you open any screen.' },
  { icon: '🥩', title: 'Respect the Body', line: 'Eat, sleep and move like a man you respect.', move: 'Cook a real meal and eat it slowly', bad: ['Grab junk on the way', 'Skip the meal and push on'], task: 'Cook one proper meal and eat it with no screen.' },
  { icon: '💬', title: 'Real Connection', line: 'Real connection fills the gap a screen only fakes.', move: 'Ask a real question and listen', bad: ['Stay behind a screen', 'Wait for someone else to reach out'], task: 'Have one real conversation today with your phone out of hand.' },
  { icon: '🛡️', title: 'Slip Plan', line: 'Plan the worst day now so it cannot surprise you.', move: 'Write your slip plan in advance', bad: ['Assume you will never slip', 'Decide it fresh when it happens'], task: 'Write a three-step plan for a slip: log it, name the trigger, restart the same day.' },
  { icon: '🔭', title: 'After Day 33', line: 'Day 33 is a checkpoint, not a finish line.', move: 'Set rules that outlast the challenge', bad: ['Go back to old habits on day 34', 'Drop every rule at once'], task: 'Write the three rules you will keep after day 33.' },
  { icon: '👑', title: 'Grandmaster', line: 'Thirty-three days. You are not the man who started. Finish it.', move: 'Choose who you will be on day 34', bad: ['Treat the end as permission', 'Coast on what you already won'], task: 'Write a note to your future self and commit to your three rules.' }
];

const CURRICULUM_33 = Array.from({ length: 33 }, (_, i) => {
  const day = i + 1;
  const t = TOPICS[i];
  const stage = STAGES.find(s => day >= s.from && day <= s.to);
  const correctAt = day % 3;
  const options = [t.bad[0], t.bad[1]];
  options.splice(correctAt, 0, t.move);
  const tfFalse = day % 2 === 0;
  return {
    day,
    stage: stage.name,
    icon: t.icon,
    title: t.title,
    line: t.line,
    move: t.move,
    question: "What's the smart move?",
    options,
    correct: correctAt,
    tfText: tfFalse ? t.bad[0] : t.move,
    tfAnswer: !tfFalse,
    task: t.task
  };
});
