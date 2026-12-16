"""Writes the sample lesson drafts used to seed local development.

These six drafts were written by Claude in a Claude Code session using the
same editorial template as the pipeline (pipeline/src/draft.ts). They are
AI drafts awaiting subject-matter review, exactly like pipeline output.

Run: python3 pipeline/samples/make_samples.py
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "bhagavad-gita", "en")

COMMON = {
    "book": "bhagavad-gita",
    "language": "en",
    "model": "claude-opus-5-5 (Claude Code session)",
    "created_at": "2026-12-16T20:00:00Z",
    "prompt_version": "lesson-v1",
    "issues": [],
}

LESSONS = [
    {
        "ref": "2.47",
        "title": "When you are afraid of making the wrong decision",
        "working_translation": "Your right is to the action alone, never to its fruits. Do not let the fruit of action be your motive, and do not be attached to not acting.",
        "context": "Arjuna has refused to fight, overwhelmed by grief and doubt at the prospect of facing his own teachers and relatives. In this part of Chapter 2, Krishna begins to explain how a person can act without being crushed by anxiety about results. This verse is one of the most quoted lines of the Gita.",
        "simple_meaning": "Your responsibility is to do your work sincerely and well. The results are not entirely in your control, so don't let them become the only reason you act, and don't use that uncertainty as an excuse to do nothing.",
        "deeper_meaning": "Many traditional commentators read this verse as the foundation of karma yoga, the discipline of action. It does not say results are unimportant; it says the doer's claim is over the action, while outcomes depend on many other factors. The verse also warns against the opposite error: withdrawing from action altogether. Commentators differ on emphasis. Some stress inner freedom from craving, others stress offering one's actions to the divine, but most agree that the teaching is about the doer's inner attitude rather than indifference to consequences.",
        "modern_application": "Imagine you have prepared for months for a job interview or a promotion. The decision depends on budgets, other candidates and the mood of a panel. If all your attention goes to the outcome, the worry itself can make your preparation and performance worse.\n\nThe verse suggests a different focus: put your full energy into what you can shape, such as your preparation, your honesty and the quality of your work, and hold the result more lightly. That is not giving up on the goal. It is refusing to let fear of the result paralyse the action.",
        "reflection_question": "Where are you currently spending more energy worrying about an outcome than improving the actions that could influence it?",
        "audio_script": "Welcome to today's lesson from the Bhagavad Gita, chapter two, verse forty-seven.\n\nHere is the verse in plain English: Your right is to the action alone, never to its fruits. Do not let the fruit of action be your motive, and do not be attached to not acting.\n\nTo understand it, picture the setting. Arjuna, a skilled warrior, stands between two armies. On the other side are his teachers, cousins and elders. He is so torn that he puts down his bow and says he will not fight. Krishna, his friend and charioteer, begins to answer him, and this verse is at the heart of that answer.\n\nIn simple terms, it says: your responsibility is to act sincerely and well. The outcome depends on many things beyond you. So don't make the result your only reason for acting, and don't let uncertainty push you into doing nothing at all.\n\nTraditional teachers call this karma yoga, the path of action. It is not a teaching of indifference. It is a teaching about where to place your attention.\n\nThink about something you are working towards right now. Maybe an exam, a job application, a difficult conversation. Notice how much of your energy goes into imagining the result, good or bad. Now notice how much goes into the preparation itself. The verse invites you to move your attention back to the part you can actually shape.\n\nHere is a question to sit with today: Where are you spending more energy worrying about an outcome than improving the actions that could influence it?\n\nThank you for listening.",
        "topics": ["fear-of-failure", "expectations", "detachment"],
        "related_refs": ["2.48", "3.19"],
        "editor_notes": "Translation of 'mā te saṅgo 'stv akarmaṇi' as 'do not be attached to not acting' follows the common reading; please confirm wording. Commentator positions are summarised generally; no individual commentator is quoted.",
    },
    {
        "ref": "2.14",
        "title": "When a hard feeling seems like it will never end",
        "working_translation": "O son of Kunti, the contacts of the senses with their objects give rise to cold and heat, pleasure and pain. They come and they go; they do not last. Bear them patiently, O descendant of Bharata.",
        "context": "Krishna is responding to Arjuna's grief. Before turning to the deeper teaching about the self, he points to something Arjuna already knows from ordinary experience: sensations and moods arise and pass away. Arjuna is addressed by two family names, 'son of Kunti' and 'descendant of Bharata'.",
        "simple_meaning": "Heat and cold, pleasure and pain all come from our contact with the world, and none of them is permanent. Rather than being ruled by each one, learn to endure them with patience.",
        "deeper_meaning": "Traditional commentators often read this verse as the first step in Krishna's argument: before speaking of the unchanging self, he points out how changeable experience is. The word titikṣasva, 'endure' or 'bear patiently', became an important term for forbearance as a spiritual quality. Patience here is not denial of pain, but the steadiness to not be overthrown by it. The next verse connects this steadiness with being fit for liberation.",
        "modern_application": "Think of a week when everything felt heavy: a stressful project, a conflict at home, bad sleep. In the middle of it, the feeling can seem permanent, as if this is simply how life is now.\n\nThis verse offers a practical reminder: feelings and conditions come and go, like weather. You can acknowledge the discomfort without assuming it will last for ever, and you can choose your next action without waiting for the feeling to disappear first. If difficult feelings persist for a long time, it is also wise to reach out to people you trust or to a professional.",
        "reflection_question": "What difficult feeling are you treating as permanent right now, and how would you act differently if you remembered that it will pass?",
        "audio_script": "Welcome to today's lesson from the Bhagavad Gita, chapter two, verse fourteen.\n\nIn plain English: The contacts of the senses with their objects give rise to cold and heat, pleasure and pain. They come and they go; they do not last. Bear them patiently.\n\nKrishna is speaking to Arjuna, who is overwhelmed by grief before a battle. Before giving his deepest teachings, Krishna starts with something simple and familiar. Think about heat and cold, he says. Think about pleasure and pain. They all come, and they all go.\n\nThe key word in this verse is often translated as 'endure' or 'bear patiently'. In the tradition it became a name for a quality of steady patience. It does not mean pretending pain isn't there. It means not letting each passing experience decide who you are or what you do.\n\nConsider your own life. Perhaps there is a stressful situation at work, or tension at home, or simply a low mood that has lasted a few days. When we are inside a hard feeling, it can seem like it will never end. This verse gently reminds us that experiences, like weather, change.\n\nYou don't have to wait for the feeling to pass before taking one small, good step. And if a heavy feeling stays with you for a long time, reaching out to someone you trust is also a wise and courageous act.\n\nHere is your reflection for today: What difficult feeling are you treating as permanent, and how would you act if you remembered that it will pass?\n\nThank you for listening.",
        "topics": ["anxiety", "grief"],
        "related_refs": ["2.15"],
        "editor_notes": "Non-clinical framing for low mood; the suggestion to seek support is deliberately general. Please review tone for the grief topic.",
    },
    {
        "ref": "2.63",
        "title": "When anger takes over your judgement",
        "working_translation": "From anger comes delusion; from delusion, confusion of memory; from confusion of memory, the loss of discernment; and when discernment is lost, a person is ruined.",
        "context": "This verse completes a short chain that begins in verse 2.62. There Krishna explains that dwelling on sense objects creates attachment, attachment creates desire, and frustrated desire becomes anger. Here he continues the chain to show where unchecked anger leads.",
        "simple_meaning": "Anger clouds the mind. A clouded mind forgets what it knows is right, and once we lose our good judgement, we act in ways that harm ourselves and others.",
        "deeper_meaning": "Verses 2.62 and 2.63 are often read together as a psychology of how a person falls away from steadiness. The 'memory' that is lost is commonly understood as the memory of one's values and understanding, not simple recall. 'Buddhi', translated here as discernment, is the faculty that judges between right and wrong. Many teachers point out that the chain can be interrupted early, before attachment hardens into anger, which is why the surrounding verses describe the person of steady wisdom who restrains the senses.",
        "modern_application": "Picture a heated argument with a family member. A small irritation grows; you stop listening; you say something you would never say when calm; later you can hardly believe it was you. That is the chain this verse describes: anger, confusion, forgetting your own values, then a choice you regret.\n\nThe practical lesson is to notice the early links. When you feel anger rising, pausing, breathing, or leaving the room for a few minutes can protect your judgement before it is lost.",
        "reflection_question": "Think of the last time anger made you act against your own values. At which link in the chain could you have paused?",
        "audio_script": "Welcome to today's lesson from the Bhagavad Gita, chapter two, verse sixty-three.\n\nIn plain English: From anger comes delusion; from delusion, confusion of memory; from confusion of memory, the loss of discernment; and when discernment is lost, a person is ruined.\n\nThis verse is the second half of a chain. In the verse just before it, Krishna explains that when we keep dwelling on something we want, attachment grows. Attachment becomes desire, and when desire is blocked, it turns into anger. Today's verse shows what happens next.\n\nAnger clouds the mind. A clouded mind forgets what it already knows, including its own values. And without clear judgement, we act in ways that hurt ourselves and others.\n\nMany teachers point out the hopeful side of this teaching. A chain has links, and links can be broken. The earlier we notice what is happening, the easier it is to stop.\n\nThink of a time when a small irritation turned into an argument, and you said something you later regretted. Looking back, you can probably see the moments: the first flash of annoyance, the point where you stopped listening, the moment you forgot what really mattered to you.\n\nNext time you feel anger rising, try a simple pause. Take a breath. Lower your voice. Step away for a few minutes if you need to. You are protecting your own judgement.\n\nHere is your reflection for today: Think of the last time anger made you act against your values. At which link in the chain could you have paused?\n\nThank you for listening.",
        "topics": ["anger"],
        "related_refs": ["2.62", "2.64"],
        "editor_notes": "'Smṛti-vibhrama' rendered as 'confusion of memory'; interpretation as memory of values is a common reading but please verify phrasing.",
    },
    {
        "ref": "3.21",
        "title": "When people are watching what you do",
        "working_translation": "Whatever a great person does, other people do the same. Whatever standard such a person sets, the world follows it.",
        "context": "In Chapter 3, Arjuna asks why he should act at all if knowledge is higher than action. Krishna explains that action is unavoidable and that even the wise should act for the welfare of the world. He gives the example of King Janaka in the previous verse and then states this general principle about example and influence.",
        "simple_meaning": "People learn more from what respected people do than from what they say. If you are in a position of influence, your actions become a standard for others.",
        "deeper_meaning": "This verse belongs to Krishna's teaching on lokasaṅgraha, acting for the holding-together or welfare of the world. Traditional readings stress that even someone who has nothing personal to gain should continue to act rightly, because others take their cue from them. In the following verses Krishna applies this to himself, saying that he too continues to act so that people are not led astray.",
        "modern_application": "A team leader who asks everyone to meet deadlines but arrives late to every meeting is teaching lateness, whatever the policy says. A parent who asks children to be kind but speaks harshly to others is teaching harshness.\n\nYou don't need a formal title for this verse to apply. Older siblings, senior colleagues, teachers and friends all set standards simply by how they behave. The practical question is not 'What do I tell people to do?' but 'What am I showing them is normal?'",
        "reflection_question": "Who is quietly learning from your example right now, and what standard are your actions setting for them?",
        "audio_script": "Welcome to today's lesson from the Bhagavad Gita, chapter three, verse twenty-one.\n\nIn plain English: Whatever a great person does, other people do the same. Whatever standard such a person sets, the world follows it.\n\nIn this chapter Arjuna is asking a sharp question. If wisdom is higher than action, why should he act at all? Krishna's answer is that action is part of life, and that the wise should keep acting for the good of the world. Then he gives this simple, powerful principle: people follow example.\n\nWe all know this from experience. Children copy what their parents do far more than what they say. New colleagues watch how experienced people really behave, not just what the handbook says.\n\nThe tradition connects this verse with an idea of acting for the welfare of everyone, of holding the world together. Even someone who has nothing to gain personally keeps acting well, because others are watching and learning.\n\nYou don't need to be a leader with a title for this to matter. If you are a parent, an older sibling, a teacher, a manager or simply a friend, your everyday actions are quietly setting a standard for someone.\n\nSo instead of asking, 'What should I tell people to do?', try asking, 'What am I showing them is normal?'\n\nHere is your reflection for today: Who is learning from your example right now, and what standard are your actions setting for them?\n\nThank you for listening.",
        "topics": ["leadership", "duty"],
        "related_refs": ["3.20", "3.22"],
        "editor_notes": "'Śreṣṭha' translated as 'a great person'; alternatives include 'the best' or 'a leading person'.",
    },
    {
        "ref": "6.5",
        "title": "When you need to pick yourself up",
        "working_translation": "One should lift oneself up by one's own self, and not let oneself sink down. For the self alone is the friend of the self, and the self alone is the enemy of the self.",
        "context": "Chapter 6 focuses on the discipline of meditation and self-mastery. Before describing how to meditate, Krishna sets out a basic principle: the responsibility for rising or falling lies within the person. The next verse explains when the self is a friend and when it is an enemy.",
        "simple_meaning": "No one else can do your inner work for you. The same mind that can drag you down can also lift you up, so learn to make it your ally.",
        "deeper_meaning": "The Sanskrit plays on the word 'ātman', which can mean self, mind or soul, and different commentators distinguish these senses differently in this verse. A common reading is that the lower, restless mind should be raised by the higher, discerning self. Verse 6.6 clarifies that for one who has mastered the mind, the mind is a friend, while for one who has not, it behaves like an enemy. The teaching stresses personal effort without denying help from teachers or grace, which other verses emphasise.",
        "modern_application": "Think about the voice in your head after a setback. One version says, 'You always fail, why bother?' Another says, 'That was hard. What can I try next?' Both are your own mind.\n\nThis verse invites you to notice which voice you are feeding. Small, consistent actions such as keeping a promise to yourself, going for that walk or finishing one task can gradually turn your own mind from critic into friend.",
        "reflection_question": "In what area of your life is your own mind acting more like an enemy than a friend, and what is one small step that would lift you up?",
        "audio_script": "Welcome to today's lesson from the Bhagavad Gita, chapter six, verse five.\n\nIn plain English: One should lift oneself up by one's own self, and not let oneself sink down. For the self alone is the friend of the self, and the self alone is the enemy of the self.\n\nChapter six of the Gita is about self-discipline and meditation. Before Krishna explains how to meditate, he states a simple but demanding principle. The responsibility for rising, or for sinking, starts within you.\n\nThe verse plays on one Sanskrit word, often translated as self, which can also mean mind. Many traditional teachers read it this way: the higher, wiser part of you should lift up the restless, discouraged part. The very next verse adds that for someone who has trained their mind, the mind becomes a friend. For someone who hasn't, it can feel like an enemy.\n\nThink about what happens in your head after a disappointment. One voice might say, 'You always mess things up.' Another might say, 'That was hard. What can I learn?' Both voices are yours. This verse invites you to notice which one you are strengthening.\n\nYou don't need a dramatic change. Keep one small promise to yourself today. Finish one task. Take one walk. Each small act of follow-through teaches your mind that it can be trusted.\n\nHere is your reflection: Where is your own mind acting more like an enemy than a friend, and what is one small step that would lift you up?\n\nThank you for listening.",
        "topics": ["discipline"],
        "related_refs": ["6.6"],
        "editor_notes": "Interpretation of the different senses of 'ātman' varies across schools; summarised neutrally.",
    },
    {
        "ref": "6.35",
        "title": "When your mind will not settle",
        "working_translation": "The Blessed Lord said: Without doubt, O mighty-armed one, the mind is restless and hard to control. But, son of Kunti, it is brought under control through steady practice and detachment.",
        "context": "In the previous verse, Arjuna honestly confesses that the mind is restless, turbulent and as hard to control as the wind. Krishna does not dismiss the complaint. He agrees with it, and then names two ways the mind can be steadied.",
        "simple_meaning": "It is normal for the mind to be restless; even Krishna agrees it is hard. But it can be trained through regular practice and by loosening our grip on what keeps pulling it away.",
        "deeper_meaning": "The pairing of 'abhyāsa' (practice) and 'vairāgya' (dispassion or detachment) is central to classical Indian teachings on meditation and also appears in the Yoga Sūtras. Practice is understood as repeated, patient effort to return the mind to its focus; detachment as reducing the craving that keeps scattering it. Many commentators note the encouragement in Krishna's reply: he validates Arjuna's difficulty before offering a method.",
        "modern_application": "If you have tried to meditate, study or simply concentrate on one task, you know how often your attention wanders to your phone, a worry, or tomorrow's plans. It is easy to conclude, 'I'm just not good at this.'\n\nThis verse says struggle is expected. What helps is practice, returning to the task again and again without self-criticism, and detachment, such as putting the phone in another room or letting go of the need for the session to feel perfect.",
        "reflection_question": "What is one regular practice and one small act of letting go that could help your mind settle this week?",
        "audio_script": "Welcome to today's lesson from the Bhagavad Gita, chapter six, verse thirty-five.\n\nIn plain English: Without doubt, the mind is restless and hard to control. But it is brought under control through steady practice and detachment.\n\nWhat makes this verse special is what comes just before it. Arjuna has been listening to teachings on meditation, and he speaks up honestly. The mind is restless, he says. It is turbulent and stubborn, as hard to hold as the wind.\n\nKrishna does not tell him he is wrong. He says: yes, without doubt, the mind is restless. Then he offers two tools.\n\nThe first is practice. Returning again and again, patiently, without giving up. The second is often translated as detachment or dispassion. Loosening our grip on the things that keep pulling the mind away. These two ideas, practice and letting go, became central to many later teachings on meditation.\n\nThink about the last time you tried to focus. Maybe you sat down to read, to pray, to study, or just to finish a piece of work. How many times did your attention wander? It is easy to decide you are simply bad at concentrating. This verse says the struggle is normal.\n\nSo try both tools this week. For practice, choose a short, regular time to focus, even five minutes. For letting go, remove one distraction, like your phone, and release the need for it to feel perfect.\n\nHere is your reflection: What is one regular practice, and one small act of letting go, that could help your mind settle this week?\n\nThank you for listening.",
        "topics": ["anxiety", "discipline"],
        "related_refs": ["6.34", "6.36"],
        "editor_notes": "Mention of the Yoga Sutras is a general cross-reference (abhyāsa-vairāgya, YS 1.12); please verify before publishing.",
    },
]

os.makedirs(OUT, exist_ok=True)
for l in LESSONS:
    rec = dict(COMMON)
    rec["ref"] = l["ref"]
    rec["draft"] = {k: v for k, v in l.items() if k != "ref"}
    with open(os.path.join(OUT, f"{l['ref']}.json"), "w", encoding="utf-8") as f:
        json.dump(rec, f, ensure_ascii=False, indent=2)
        f.write("\n")
print(f"wrote {len(LESSONS)} drafts to {OUT}")
