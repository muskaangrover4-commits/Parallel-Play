import type {
  PromptCategory,
  PromptDefinition,
  PromptBucket,
  ResponseType,
} from "@/lib/types";

type PromptSeed = Record<PromptCategory, string[]>;

const PROMPT_SEED: PromptSeed = {
  "Show Me": [
    "Send a picture of something that reminded you of me instantly.",
    "Show me the most “you-coded” thing near you right now.",
    "Show me your favorite meal or snack from today.",
    "Show me the weirdest thing you saw today.",
    "Show me your current view, no explanation.",
    "Show me an object in your room that feels suspiciously like your personality.",
    "Send a photo of something that would make me laugh.",
    "Show me what your energy looks like right now.",
    "Send the most dramatic lighting situation you encountered today.",
    "Show me one thing from today you wish I saw in person.",
    "Show me the most chaotic item in your bag today.",
    "Send a picture of something you would absolutely buy for me as a joke.",
    "Show me the object that best represents your mental state.",
    "Show me your most elite snack decision today.",
    "Send a picture that says “today was a lot.”",
  ],
  "Rate This": [
    "Rate your lunch like you’re a food critic with personal issues.",
    "Rate today’s vibes out of 10.",
    "Rate your outfit from “would repeat” to “public apology.”",
    "Rate your productivity today without lying.",
    "Rate the main character energy of your day.",
    "Rate the emotional stability of your decisions today.",
    "Rate the weather like it personally offended you.",
    "Rate how much you needed a hug today.",
    "Rate the most annoying thing that happened today.",
    "Rate your current face card.",
    "Rate your bed-to-floor ratio today.",
    "Rate your day as if it were a terrible Yelp review.",
    "Rate your self-control today.",
    "Rate your meal based purely on aesthetics.",
    "Rate your current life soundtrack.",
  ],
  "Guess Me": [
    "Guess what tiny thing annoyed me today.",
    "Guess which meal I liked best today.",
    "Guess what moment made me think of you.",
    "Guess what my energy level is right now.",
    "Guess which song would describe my mood today.",
    "Guess what I would complain about first if we were together right now.",
    "Guess which object near me I’ve emotionally attached meaning to.",
    "Guess what part of today I’d retell dramatically.",
    "Guess what I needed more of today.",
    "Guess what would instantly improve my mood right now.",
    "Guess what color today felt like for me.",
    "Guess what I would have rated highest today.",
    "Guess my most red flag behavior from the last 24 hours.",
    "Guess what I’d want you to notice if you were here.",
    "Guess whether I handled today elegantly or barely.",
  ],
  "Red Flag / Green Flag": [
    "What is one green flag thing you did today?",
    "What is one red flag thing you did today?",
    "What is one red flag meal choice you made today?",
    "What is one green flag thing I would be proud of?",
    "What tiny red flag behavior did you justify to yourself today?",
    "What green flag moment made you feel like a functioning adult?",
    "What was your most defendable red flag of the day?",
    "What was your least defendable green flag flex?",
    "Which choice today made you seem more emotionally evolved than you actually are?",
    "What thing today would get debated in Delulu Court?",
    "What did you do today that screamed “I need supervision”?",
    "What did you do today that screamed “future husband / wife / partner material”?",
    "Which behavior today deserves a yellow flag at minimum?",
    "What’s a green flag thing you wish I had witnessed?",
    "What’s one thing you did today that was lowkey lovable?",
  ],
  "Soft Hours": [
    "What’s one thing you wish I had seen today?",
    "What felt comforting today?",
    "What made today easier than expected?",
    "What tiny thing mattered more than it should have?",
    "What part of today would I understand without explanation?",
    "What moment made you feel most like yourself?",
    "What did you need but not ask for today?",
    "What would have made today gentler?",
    "What are you carrying from today into tomorrow?",
    "What made you feel safe today?",
    "What did you notice because you were alone?",
    "What did you miss today?",
    "What do you want me to know before you sleep?",
    "What’s one feeling you had today that didn’t make sense until later?",
    "What quiet moment stayed with you?",
  ],
  "Side Quest": [
    "Your side quest is to photograph the most absurd snack available.",
    "Your side quest is to find something today that looks like it has lore.",
    "Your side quest is to take a photo like you’re secretly in a movie.",
    "Your side quest is to romanticize one boring part of today.",
    "Your side quest is to narrate your current situation like a wildlife documentary.",
    "Your side quest is to find the most boyfriend/girlfriend/partner-coded object near you.",
    "Your side quest is to create a 3-word museum caption for a random object.",
    "Your side quest is to send proof of one tiny win.",
    "Your side quest is to make me laugh using only one image and three words.",
    "Your side quest is to present your drink like it deserves an award.",
    "Your side quest is to find the most suspiciously attractive food item today.",
    "Your side quest is to capture evidence that your day was fake.",
    "Your side quest is to send the most “you had to be there” moment anyway.",
    "Your side quest is to build a mini moodboard for your day.",
    "Your side quest is to send me one thing you would steal from your own day and give to me.",
  ],
  "Delulu Court": [
    "Present one case for why your behavior today was justified.",
    "What opinion did you have today that belongs in Delulu Court?",
    "What’s your defense for the weirdest decision you made today?",
    "What did you say to yourself today that sounded lawful but was nonsense?",
    "What tiny drama are you overinvested in?",
    "What made you feel like the universe was sending signs when it absolutely was not?",
    "What assumption did you make today with no evidence?",
    "What are you fully willing to defend despite being wrong?",
    "What deserves a courtroom sketch from your day?",
    "What moment today made you the problem in a funny way?",
  ],
  "Would You Still Like Me If": [
    "Would you still like me if I rated all meals based on crunch alone?",
    "Would you still like me if my coping mechanism was buying overpriced snacks?",
    "Would you still like me if I dramatically overreacted to weather?",
    "Would you still like me if I needed 14 business days to text back thoughtfully?",
    "Would you still like me if I narrated my errands like a hero’s journey?",
    "Would you still like me if I secretly believed my bad decisions build character?",
    "Would you still like me if I judged people by their airport behavior?",
    "Would you still like me if I had one deeply unreasonable food opinion?",
    "Would you still like me if my comfort item was objectively embarrassing?",
    "Would you still like me if I turned minor inconveniences into plotlines?",
  ],
  "Tiny Fights": [
    "What is one stupid debate we would absolutely have in person today?",
    "Which is better today: comfort or aesthetics?",
    "Was your snack choice elite or criminal?",
    "Would I defend your meal or report it?",
    "Which is more intimate: sending a bad photo or a voice note?",
    "Is being late worse than being vague?",
    "Is this outfit giving icon or concern?",
    "Who is more likely to survive travel chaos, you or me?",
    "What is morally superior today: fries or dessert?",
    "Which matters more right now: sleep, snacks, or attention?",
    "Should today be remembered fondly or buried?",
  ],
  "Couple Lore": [
    "What’s a detail from today that belongs in our lore?",
    "What would become an inside joke if we were together for this moment?",
    "What title would this chapter of us have?",
    "What tiny habit of mine came to mind today?",
    "What thing from today would future us laugh about?",
    "What memory did today accidentally remind you of?",
    "What object from today belongs in our fake museum?",
    "What should the caption be for today in our relationship archive?",
    "What would we name the vibe of today?",
    "What is one detail only we would understand?",
  ],
  "Main Character Energy": [
    "What scene from today would make the trailer?",
    "If your day had an opening line, what would it be?",
    "What outfit moment today deserved a soundtrack?",
    "What was your accidental cinema shot today?",
    "What part of today made you feel hot, tragic, or both?",
    "What would the audience yell at the screen about?",
    "What one-liner would your character say today?",
    "What was your most photogenic or dramatic moment?",
    "If today had a genre, what was it?",
    "What was your worst supporting character encounter?",
  ],
};

const CATEGORY_META: Record<
  PromptCategory,
  {
    bucket: PromptBucket;
    suggestedResponseType: ResponseType;
    textGuidance?: string;
  }
> = {
  "Show Me": {
    bucket: "visual",
    suggestedResponseType: "photo",
    textGuidance: "One image and a tiny caption is enough.",
  },
  "Rate This": {
    bucket: "playful",
    suggestedResponseType: "text",
    textGuidance: "Keep it punchy. A number plus one dramatic note works.",
  },
  "Guess Me": {
    bucket: "deeper",
    suggestedResponseType: "text",
    textGuidance: "One smart guess. No essays required.",
  },
  "Red Flag / Green Flag": {
    bucket: "playful",
    suggestedResponseType: "text",
    textGuidance: "One confession is plenty.",
  },
  "Soft Hours": {
    bucket: "deeper",
    suggestedResponseType: "voice",
    textGuidance: "Keep it soft. One to three lines max.",
  },
  "Side Quest": {
    bucket: "playful",
    suggestedResponseType: "photo",
    textGuidance: "Proof, please. Caption optional.",
  },
  "Delulu Court": {
    bucket: "playful",
    suggestedResponseType: "voice",
    textGuidance: "Make your case in under 45 seconds.",
  },
  "Would You Still Like Me If": {
    bucket: "playful",
    suggestedResponseType: "voice",
    textGuidance: "One honest defense is enough.",
  },
  "Tiny Fights": {
    bucket: "playful",
    suggestedResponseType: "text",
    textGuidance: "Pick a side. Be a little dramatic.",
  },
  "Couple Lore": {
    bucket: "deeper",
    suggestedResponseType: "voice",
    textGuidance: "One detail for the archive.",
  },
  "Main Character Energy": {
    bucket: "playful",
    suggestedResponseType: "photo",
    textGuidance: "Treat it like a trailer still or a one-liner.",
  },
};

export function getCategoryMeta(category: PromptCategory) {
  return CATEGORY_META[category];
}

function createPromptId(category: PromptCategory, text: string) {
  return `${category.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}-${text
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)}`;
}

export const PROMPT_LIBRARY: PromptDefinition[] = (
  Object.entries(PROMPT_SEED) as [PromptCategory, string[]][]
).flatMap(([category, prompts]) =>
  prompts.map((text) => ({
    id: createPromptId(category, text),
    text,
    category,
    bucket: CATEGORY_META[category].bucket,
    suggestedResponseType: CATEGORY_META[category].suggestedResponseType,
    textGuidance: CATEGORY_META[category].textGuidance,
  })),
);

export const PROMPT_BY_ID = Object.fromEntries(
  PROMPT_LIBRARY.map((prompt) => [prompt.id, prompt]),
) as Record<string, PromptDefinition>;
