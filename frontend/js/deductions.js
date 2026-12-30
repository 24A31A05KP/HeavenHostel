// The only information passed in is the current objective and evidence already kept.
// No answers, spawn points, key locations or room numbers enter the hint text.
const card = (id, known, ...lines) => ({ id, known, lines });
const puzzles = {
  drawer: ["names"], cipher: ["cipher","postcard"], book: ["bookNote"],
  fuse: ["card1","card2"], radio: ["stations","draft"], keys: ["k1","k2"],
  rat: ["cheese"], lever: ["handle"], cellar: ["cellarNote"], candles: ["d1","d2","d3"]
};
const incomplete = {
  drawer: ["VIKRAAL signed his note with more than his name.", "Which number in his story would also appear in a register?", "Keep that number. Look for a roll call that someone has tried to change.", "Two groups of boys treated him differently. A mark beside a name could tell you which was which."],
  cipher: ["The next lock takes a word.", "Who would have known VIKRAAL before the hostel did?", "His schoolwork and a message from home belong together.", "One gives a jumble of letters. The other tells you what kind of word to make."],
  book: ["VIKRAAL spent much of his time alone.", "What could keep a lonely student company for hours?", "Look for an adult’s recollection of what he read.", "A detail about the outside of a favourite book will matter more than its title."],
  fuse: ["The power circuit has several switches.", "A switch can be right on its own and still leave the circuit wrong.", "Someone maintaining a circuit would keep a written pattern.", "Check the edges of any instructions you collect. A torn list may be incomplete."],
  radio: ["The radio has many possible frequencies.", "Think of a song that would remind VIKRAAL of home.", "A broadcast list might say which station played it.", "If a number is missing, someone who listened regularly may have written down how to tune in."],
  keys: ["The hooks identify rooms, not people.", "Which boy did VIKRAAL trust?", "A name alone cannot identify a hook. Look for a record of how the rooms were assigned.", "Two lists could connect a boy’s place in line to a number."],
  rat: ["Something small is keeping out of reach.", "A frightened animal needs a reason to come out.", "Think about what it could smell before it sees you.", "Look for something edible you can spare. A tool would only frighten it."],
  lever: ["The mechanism has lost a part.", "Imagine trying to turn it with your bare hand.", "What would give you enough leverage?", "A loose grip is easy to mistake for scrap. Check objects you can pick up, too."],
  cellar: ["The lock expects a sequence.", "VIKRAAL would need a way to remember his own combination.", "Look for a private note about what he wanted to keep safe.", "A reminder can explain both what to count and the order to read it."],
  candles: ["The registers bear familiar names.", "An alphabetical list won’t tell you what happened.", "Think about the difference between a register and a diary.", "Look for a personal account of who joined in first and who followed."],
};
const partial = {
  cipher: ["The notebook shows a scrambled word.", "The writer mentions a game he played at home.", "A family message may give the rules of that game.", "Keep the letters unchanged until you know what the word describes."],
  postcard: ["Mom describes a word game.", "Her example teaches a rule. It is a practice round.", "What would her son need to write down to play it?", "Look for a word in his handwriting that seems to make no sense."],
  card1: ["The electrician’s list ends in a tear.", "Keep every position marked on this half.", "A torn edge means some instructions could still be missing.", "Look for a continuation that adds to the list without repeating the heading."],
  card2: ["One card begins halfway through a list.", "The word “also” links it to an earlier instruction.", "The final line only makes sense once you know both sets.", "Look for a matching heading and the start of the switch list."],
  stations: ["One frequency has burned away.", "The handwriting on the card explains why that station mattered.", "Who might VIKRAAL have shared his favourite station with?", "Look for a personal message comparing two stations."],
  draft: ["VIKRAAL describes a gap between stations.", "A gap is a distance along the dial.", "You still need a starting frequency.", "Look for a list that pairs a station name with its number."],
  k1: ["The first list gives an order for the rooms.", "The order lets you translate a position into a number.", "You still need a person’s place in that order.", "Look for a second entry that describes someone by where he slept."],
  k2: ["One entry gives Owen’s place in a row.", "A place in line is different from a room label.", "Which end did the warden count from?", "Look for a record that defines the first room in the row."],
};
const complete = {
  drawer: ["Some names have been crossed out.", "Read the pencilled sentence as a counting rule.", "Which boys apologised? Count just those marks.", "Keep the room number intact. The count supplies the remaining digit."],
  cipher: ["You have a notebook and Mom’s postcard.", "Her example changes the order while keeping the same letters.", "Use the description on the postcard to narrow the possibilities.", "Cross out each notebook letter as you use it. A correct word leaves none behind."],
  book: ["The warden remembered a particular cover.", "He remembered its appearance, even without a title.", "Compare the covers with the description in your note.", "Light can change the shade. Compare neighbouring books before committing."],
  fuse: ["Both halves of the switch list are in your bag.", "Treat the torn cards as one instruction.", "Mark every switch that appears on either half.", "Check every unmarked switch against the final line before testing the circuit."],
  radio: ["The station card and draft mention the same broadcast.", "One source gives a starting value and the other gives a distance.", "Read “above” as a direction on the dial.", "Move by whole MHz and keep the decimal part of the starting frequency."],
  keys: ["Both lists describe the same row.", "Read Owen’s entry as a position in a queue.", "Line up the numbered list in the warden’s counting order.", "Count the first entry as one. Match the entry you land on to its hook."],
  rat: ["You have a piece of cheese.", "Its smell could reach something you can barely see.", "Think like a timid animal. Where would you feel safe enough to eat?", "Offer the bait at the animal’s own opening and give it time."],
  lever: ["You are carrying a loose handle.", "Look for the shape that matches the broken fitting.", "A repair and a movement are two separate actions.", "When the grip holds, try using the mechanism again."],
  cellar: ["VIKRAAL wrote down a way to count chalk marks.", "Keep each group separate. The lock has more than one digit.", "A slash completes a bundle. Include the little strokes left over.", "Order the totals by the compass sequence in the note, regardless of which group you saw first."],
  candles: ["You have all three diary fragments.", "Join the fragments by the numbers beside the names.", "Leave out anyone who apologised. The order of the laughter matters.", "Match each diary entry to a register in sequence, even when neighbouring entries are far apart."],
};
export function deduce(next, has, flag) {
  if (!flag("gate_broken")) return has("gate_stone")
    ? card("stone","You are carrying a heavy stone.","The gate is stronger than its fastening.","Aim the weight at the weakest link.","One blow may only loosen it. Watch for changes after each strike.")
    : card("gate","A chain holds the gate shut.","The links have survived years of pulling.","Try impact instead of pulling.","Something loose and heavy enough to hold could serve as a hammer.");
  if (!flag("main_unlocked")) {
    if (has("main_key")) return card("iron","The iron key is in your bag.","Think back to what stopped you after the chain.","The key’s size suggests a heavy lock.","Face the fastening that kept you from entering and try the key.");
    if (has("door_warning")) return card("warning","You kept a warning.","The warning describes what happens after you enter.","His message will matter once you can enter.","For now, inspect ordinary objects that might conceal something small and metal.");
    return card("entry","The chain is broken, but the entrance is locked.","Breaking one lock does not mean you must break another.","Someone needed a way to get back in.","Inspect things that can hide a small object. A key can disappear against a dark surface.");
  }
  if (!next) {
    if (!flag("letter_found")) return has("blade")
      ? card("blade","You finished all ten puzzles and have a blade.","After ten puzzles, why would a letter need a blade?","A seam can conceal paper without a lock.","Recall what moved back and forth. Inspect its stitching.")
      : card("wish","You finished all ten puzzles.","What did the ten puzzles tell you about the last wish?","Ordinary stitching can hide a message.","A small cutting edge could undo what a needle did.");
    if (!flag("room_entered")) return card("letter","You have VIKRAAL’s letter.","The letter still has a destination.","Remember what the dead leave behind besides their names.","A flat surface can open like a door. Look for a seam.");
    return card("rest","You have reached VIKRAAL’s private space.","He wanted the letter returned.","Think about where a tired student would finally feel safe.","Let the letter rest where he once slept.");
  }
  if (next==="drawer" && has("pz_warden_note") && !has("names")) {
    if (has("ramuNote")) return card("warden_boy","The warden’s note and VIKRAAL’s note share a number.",
      "Check which part of the lock that number could fill.",
      "The warden mentions a list, but he only counted a few entries.",
      "Look for names someone tried to erase. The number of those marks will finish the code.");
    return card("warden","The warden describes a four-digit lock.",
      "Two different records supply those digits.",
      "A student’s own note might identify the number the warden left out.",
      "The rest depends on a list someone marked after writing it.");
  }
  if (next==="drawer" && !has("names") && !has("ramuNote")) return has("door_warning")
    ? card("warningNote","You kept the warning at the entrance.","Read the last lines again.","Separate the writer’s fear from the detail you can check.","The writer suggests a starting point. What personal message might have been left there?")
    : card("first","You have entered the hostel.","Someone here wanted to be heard.","Look for a message in a student’s own handwriting.","A folded page with a signature can tie a name to a number.");
  if (next==="cellar" && !has("cellar_key") && !flag("cellar_unlocked"))
    return card("hatch","A second lock bars the way.","Do your keys fit this kind of lock?","A key that opens a door may be useless on a hatch.","Check the labels on keys you collect. A small glint may be easier to spot by changing your angle.");
  if (next==="lever" && flag("lever_fitted")) return card("fitted","The handle is attached.","The repair restored the grip.","The mechanism is still in its old position.","Use the repaired part to move it through its travel.");
  const kept=puzzles[next].filter(has);
  if (!kept.length) return card(next+"_start",...incomplete[next]);
  if (kept.length===puzzles[next].length) return card(next+"_ready",...complete[next]);
  if (next==="candles") {
    const gaps=puzzles.candles.filter(k=>!has(k)).map(k=>({d1:"the beginning",d2:"the middle",d3:"the end"})[k]);
    return card("diary_"+kept.join("_"),"You kept "+(kept.length===1?"one diary fragment.":"two diary fragments."),
      "Read the numbers beside the names you have so far.",
      "The sequence is missing "+gaps.join(" and ")+".",
      "Use the gaps to recognise which diary entries still belong in the sequence.");
  }
  return card("only_"+kept[0],...partial[kept[0]]);
}
