extends Node

const SAVE_PATH := "user://log_kya_kahenge_save.json"

var first_name: String = "Aarav"
var last_name: String = "Sharma"
var city_name: String = "Indore"
var age: int = 5
var time_of_day: String = "morning"
var energy: int = 100
var quest_completed: bool = false
var chapter_index: int = 0

var health: int = 82
var mental_peace: int = 75
var academics: int = 45
var street_smarts: int = 30
var izzat: int = 55
var money: int = 50

var papa_bond: int = 74
var maa_bond: int = 84
var friend_name: String = "Rohan"
var friend_bond: int = 60
var rival_name: String = "Rishabh Verma"
var rivalry: int = 35

var diary: Array = []

var chapters: Array = [
	{
		"age": 5, "npc": "rival", "title": "The Oversized School Uniform",
		"prompt": "First week at school. Your rival laughs at your steel tiffin with leftover roti-sabzi while he eats Maggi.",
		"choices": [
			{"label": "Eat quietly and share half with the kid sitting alone (+6 Sukoon, +10 Friend)", "sukoon": 6, "friend": 10, "maa": 6, "outcome": "You share your paratha with Rohan. A quiet friendship begins."},
			{"label": "Snap back: 'My Maa cooks better than packet noodles!' (+6 Duniya-daari, +12 Rivalry)", "street": 6, "izzat": 4, "rivalry": 12, "outcome": "The class goes 'oooooh!' You win the moment, and make a rival."}
		]
	},
	{
		"age": 9, "npc": "friend", "title": "Broken Window & Gali Politics",
		"prompt": "Your straight drive shatters Uncle Verma's window! Everyone runs. Uncle storms out with your ₹40 ball.",
		"choices": [
			{"label": "Stay back, apologize, and face Papa (-₹150, +8 Papa, +8 Izzat)", "money": -150, "papa": 8, "izzat": 8, "sukoon": -4, "outcome": "Papa pays ₹150 without arguing, lectures you, then quietly puts balm on your knee."},
			{"label": "Run away and blame someone else (+6 Duniya-daari, -14 Friend)", "street": 6, "friend": -14, "izzat": -6, "outcome": "You escape the scolding, but nobody in the gali trusts a runner."}
		]
	},
	{
		"age": 13, "npc": "papa", "title": "The 'Sharma-ji Ka Beta' Benchmark",
		"prompt": "You scored 78%. At the sabzi market, Rishabh's dad brags he got 95%. Papa goes silent on the ride home.",
		"choices": [
			{"label": "Ask Papa for extra evening tuition and lock in (+12 Skill, +10 Papa, -8 Sukoon)", "academics": 12, "papa": 10, "sukoon": -8, "izzat": 8, "outcome": "Your evenings shrink to tuition rooms and R.D. Sharma problems."},
			{"label": "Tell Papa honestly: 'Please don't compare me' (+8 Sukoon, +8 Maa)", "sukoon": 8, "maa": 8, "papa": -4, "outcome": "Papa snaps, but Maa quietly serves you an extra mango after dinner."}
		]
	},
	{
		"age": 18, "npc": "papa", "title": "12th Results & The Fee Receipt",
		"prompt": "You got an outstation college offer (₹1.4L/yr). You catch Papa checking PF loan eligibility on his phone.",
		"choices": [
			{"label": "Take the outstation college + education loan (-₹20,000, +12 Duniya-daari)", "money": -20000, "street": 12, "papa": 8, "outcome": "Maa packs mathri. Papa hands you ₹2,000 at the train window and walks away fast."},
			{"label": "Join local college to save Papa's PF (+₹15,000, +14 Papa, +12 Maa)", "money": 15000, "papa": 14, "maa": 12, "sukoon": -6, "outcome": "You stay in your childhood bedroom and save the family lakhs."}
		]
	},
	{
		"age": 23, "npc": "maa", "title": "First Salary & Reality of Bills",
		"prompt": "Your first ₹32,000 salary hits! Rent eats half, and Papa's 12-year-old scooter broke down twice this week.",
		"choices": [
			{"label": "Send ₹10,000 home & fix Papa's scooter (-₹10,000, +16 Papa, +18 Maa, +12 Sukoon)", "money": -10000, "papa": 16, "maa": 18, "sukoon": 12, "outcome": "Maa cries on the video call. Papa brags about you to the milkman."},
			{"label": "Start an SIP & keep emergency cash (+₹12,000, +8 Duniya-daari)", "money": 12000, "street": 8, "sukoon": 6, "outcome": "Watching your emergency fund cross ₹50,000 gives you real peace."}
		]
	},
	{
		"age": 31, "npc": "maa", "title": "The Sandwich Generation",
		"prompt": "Papa needs knee surgery (₹90,000 after insurance). Meanwhile your rival just bought a 3BHK flat.",
		"choices": [
			{"label": "Pay Papa's hospital bill without blinking (-₹90,000, +18 Papa, +16 Maa)", "money": -90000, "papa": 18, "maa": 16, "sukoon": 10, "outcome": "Holding Maa's hand outside the OT, you realize LinkedIn flexes mean nothing."}
		]
	},
	{
		"age": 40, "npc": "papa", "title": "The Torch Passes",
		"prompt": "You turn 40. Papa retires today. Maa dreams of visiting Char Dham.",
		"choices": [
			{"label": "Sponsor Maa-Papa's dream pilgrimage (-₹80,000, +20 Maa, +18 Papa, +18 Sukoon)", "money": -80000, "maa": 20, "papa": 18, "sukoon": 18, "outcome": "Maa sends a selfie from the mountains, smiling like a 20-year-old."}
		]
	}
]

func _ready() -> void:
	load_game()

func get_current_chapter() -> Dictionary:
	return chapters[clampi(chapter_index, 0, chapters.size() - 1)]

func get_height_scale() -> float:
	if age <= 7:
		return 0.74
	if age <= 12:
		return 0.84
	if age <= 16:
		return 0.94
	return 1.02

func apply_choice(choice: Dictionary) -> String:
	health = clampi(health + int(choice.get("health", 0)), 0, 100)
	mental_peace = clampi(mental_peace + int(choice.get("sukoon", 0)), 0, 100)
	academics = clampi(academics + int(choice.get("academics", 0)), 0, 100)
	street_smarts = clampi(street_smarts + int(choice.get("street", 0)), 0, 100)
	izzat = clampi(izzat + int(choice.get("izzat", 0)), 0, 100)
	money += int(choice.get("money", 0))
	papa_bond = clampi(papa_bond + int(choice.get("papa", 0)), 0, 100)
	maa_bond = clampi(maa_bond + int(choice.get("maa", 0)), 0, 100)
	friend_bond = clampi(friend_bond + int(choice.get("friend", 0)), 0, 100)
	rivalry = clampi(rivalry + int(choice.get("rivalry", 0)), 0, 100)
	quest_completed = true
	var outcome: String = str(choice.get("outcome", ""))
	diary.push_front({"age": age, "title": get_current_chapter()["title"], "text": outcome})
	save_game()
	return outcome

func advance_age() -> void:
	if chapter_index + 1 < chapters.size():
		chapter_index += 1
		age = int(chapters[chapter_index]["age"])
		quest_completed = false
		energy = 100
		time_of_day = "morning"
		if age >= 23:
			money += 45000
		save_game()

func resolve_hospital(bill: int, ask_papa: bool) -> String:
	health = maxi(75, health + 45)
	energy = maxi(75, energy)
	if ask_papa:
		if papa_bond >= 65:
			papa_bond = clampi(papa_bond - 4, 0, 100)
			mental_peace = clampi(mental_peace - 4, 0, 100)
			save_game()
			return "Papa sighed, paid the ₹%d bill, and told you to walk carefully!" % bill
		else:
			money -= bill
			mental_peace = clampi(mental_peace - 8, 0, 100)
			save_game()
			return "Papa refused! You took the ₹%d bill yourself. Balance: ₹%d" % [bill, money]
	else:
		money -= bill
		save_game()
		return "Paid ₹%d hospital bill. Balance: ₹%d" % [bill, money]

func save_game() -> void:
	var data := {
		"age": age, "chapter_index": chapter_index, "quest_completed": quest_completed,
		"health": health, "mental_peace": mental_peace, "academics": academics,
		"street_smarts": street_smarts, "izzat": izzat, "money": money,
		"papa_bond": papa_bond, "maa_bond": maa_bond, "friend_bond": friend_bond,
		"rivalry": rivalry, "energy": energy, "diary": diary
	}
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(data))

func load_game() -> void:
	if not FileAccess.file_exists(SAVE_PATH):
		return
	var f := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if not f:
		return
	var parsed = JSON.parse_string(f.get_as_text())
	if typeof(parsed) == TYPE_DICTIONARY:
		age = int(parsed.get("age", age))
		chapter_index = int(parsed.get("chapter_index", chapter_index))
		quest_completed = bool(parsed.get("quest_completed", quest_completed))
		health = int(parsed.get("health", health))
		mental_peace = int(parsed.get("mental_peace", mental_peace))
		academics = int(parsed.get("academics", academics))
		street_smarts = int(parsed.get("street_smarts", street_smarts))
		izzat = int(parsed.get("izzat", izzat))
		money = int(parsed.get("money", money))
		papa_bond = int(parsed.get("papa_bond", papa_bond))
		maa_bond = int(parsed.get("maa_bond", maa_bond))
		friend_bond = int(parsed.get("friend_bond", friend_bond))
		rivalry = int(parsed.get("rivalry", rivalry))
		energy = int(parsed.get("energy", energy))
		diary = parsed.get("diary", [])
