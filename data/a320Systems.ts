// The A320 systems question bank (15 Dec 2026, the user's file
// a320_systems_questions.json): 100 multiple-choice questions on the
// A318/A319/A320/A321's systems, from the FCOM's DSC chapters, each with four
// options, the answer, why and the FCOM reference. The A320 Systems Quiz
// (components/systemsquiz) draws ten of them at random. To change the bank,
// regenerate this file from a new JSON of the same shape.

export type SystemsLetter = "A" | "B" | "C" | "D";
export type SystemsDifficulty = "easy" | "normal" | "hard";

export type SystemsQuestion = {
  id: number;
  difficulty: SystemsDifficulty;
  ata_chapter: string;
  system: string;
  question: string;
  options: Record<SystemsLetter, string>;
  answer: SystemsLetter;
  explanation: string;
  reference: string;
};

export const SYSTEMS_LETTERS: readonly SystemsLetter[] = ["A", "B", "C", "D"];

export const A320_SYSTEMS_QUESTIONS: readonly SystemsQuestion[] = [
  {
    "id": 1,
    "difficulty": "easy",
    "ata_chapter": "20",
    "system": "Aircraft General",
    "question": "What is the certified maximum number of passenger seats on the A320?",
    "options": {
      "A": "150",
      "B": "186",
      "C": "220",
      "D": "180"
    },
    "answer": "D",
    "explanation": "The seating layout may vary, but the certified maximum is 180 seats.",
    "reference": "DSC-20-10"
  },
  {
    "id": 2,
    "difficulty": "easy",
    "ata_chapter": "20",
    "system": "Aircraft General",
    "question": "How is the A320 cockpit designed in terms of occupants?",
    "options": {
      "A": "Two-member flight crew plus one observer",
      "B": "Three-member flight crew, no observer",
      "C": "Two-member flight crew plus places for two observers",
      "D": "Two-member flight crew, no observer seats"
    },
    "answer": "C",
    "explanation": "The cockpit is designed for a two-member crew and has places for 2 observers (third and fourth occupant folding seats).",
    "reference": "DSC-20-10"
  },
  {
    "id": 3,
    "difficulty": "easy",
    "ata_chapter": "21",
    "system": "Air Conditioning / Pressurization / Ventilation",
    "question": "How many independently controlled temperature zones does the air conditioning system have?",
    "options": {
      "A": "Three: cockpit, forward cabin and aft cabin",
      "B": "Two: cockpit and cabin",
      "C": "Four: cockpit, forward, mid and aft cabin",
      "D": "One: the whole fuselage"
    },
    "answer": "A",
    "explanation": "The system maintains a selected temperature in three independently controlled zones: COCKPIT, FWD CABIN and AFT CABIN.",
    "reference": "DSC-21-10-10"
  },
  {
    "id": 4,
    "difficulty": "normal",
    "ata_chapter": "21",
    "system": "Air Conditioning / Pressurization / Ventilation",
    "question": "During cruise, by how much can the cabin crew adjust a cabin zone temperature selected from the cockpit (via the Forward Attendant Panel)?",
    "options": {
      "A": "±1 °C",
      "B": "±4.5 °C",
      "C": "±2.5 °C",
      "D": "±5 °C"
    },
    "answer": "C",
    "explanation": "The FAP has limited authority of ±2.5 °C (±4.5 °F) around the temperature selected in the cockpit.",
    "reference": "DSC-21-10-10"
  },
  {
    "id": 5,
    "difficulty": "easy",
    "ata_chapter": "21",
    "system": "Air Conditioning / Pressurization / Ventilation",
    "question": "What temperature corresponds to the 12 o'clock position of a zone temperature selector?",
    "options": {
      "A": "24 °C",
      "B": "21 °C",
      "C": "18 °C",
      "D": "30 °C"
    },
    "answer": "A",
    "explanation": "COLD = 18 °C, 12 o'clock = 24 °C, HOT = 30 °C.",
    "reference": "DSC-21-10-50"
  },
  {
    "id": 6,
    "difficulty": "hard",
    "ata_chapter": "21",
    "system": "Air Conditioning / Pressurization / Ventilation",
    "question": "Which condition triggers a CKPT / FWD CAB / AFT CAB DUCT OVHT caution?",
    "options": {
      "A": "Duct temperature above 70 °C for more than 30 s",
      "B": "Pack compressor outlet temperature above 260 °C",
      "C": "Duct temperature above 88 °C, or above 80 °C four times during one flight",
      "D": "Duct temperature above 80 °C once"
    },
    "answer": "C",
    "explanation": "Duct overheat is declared above 88 °C (or 80 °C four times in one flight). The hot air and trim air valves close; the FAULT light goes off below 70 °C once HOT AIR is selected OFF. 260 °C is the PACK OVHT threshold.",
    "reference": "DSC-21-10-60"
  },
  {
    "id": 7,
    "difficulty": "normal",
    "ata_chapter": "21",
    "system": "Air Conditioning / Pressurization / Ventilation",
    "question": "The two pneumatic safety valves prevent the cabin differential pressure from exceeding which limits?",
    "options": {
      "A": "9.0 PSI above and 0.5 PSI below ambient",
      "B": "7.5 PSI above and 1 PSI below ambient",
      "C": "8.06 PSI above and 2 PSI below ambient",
      "D": "8.6 PSI above ambient and 1 PSI below ambient"
    },
    "answer": "D",
    "explanation": "Two independent pneumatic safety valves on the rear pressure bulkhead limit ΔP to +8.6 PSI / −1 PSI.",
    "reference": "DSC-21-20-20"
  },
  {
    "id": 8,
    "difficulty": "easy",
    "ata_chapter": "21",
    "system": "Air Conditioning / Pressurization / Ventilation",
    "question": "In automatic mode, what is the maximum cabin altitude the pressure controller allows?",
    "options": {
      "A": "10 000 ft",
      "B": "8 000 ft",
      "C": "6 000 ft",
      "D": "14 000 ft"
    },
    "answer": "B",
    "explanation": "The controller limits cabin pressure to 8 000 ft maximum and optimizes it during climb and descent.",
    "reference": "DSC-21-20-30"
  },
  {
    "id": 9,
    "difficulty": "hard",
    "ata_chapter": "21",
    "system": "Air Conditioning / Pressurization / Ventilation",
    "question": "With pressurization in AUTO and ΔP below 1 PSI, what happens to the outflow valve when the RAM AIR pushbutton is set ON?",
    "options": {
      "A": "It is driven fully closed",
      "B": "It does not move; the crew must open it in MAN mode",
      "C": "It is driven about 50 % open",
      "D": "It is driven fully open"
    },
    "answer": "C",
    "explanation": "With RAM AIR ON, ΔP < 1 PSI and automatic control, the outflow valve opens about 50 %. Under manual control it does not open automatically.",
    "reference": "DSC-21-20-20"
  },
  {
    "id": 10,
    "difficulty": "easy",
    "ata_chapter": "22",
    "system": "Auto Flight",
    "question": "How many Flight Management and Guidance Computers (FMGCs) does the FMGS contain?",
    "options": {
      "A": "Four",
      "B": "Two",
      "C": "Three",
      "D": "One"
    },
    "answer": "B",
    "explanation": "The FMGS contains two FMGCs, two MCDUs, one FCU and two FACs.",
    "reference": "DSC-22_10"
  },
  {
    "id": 11,
    "difficulty": "normal",
    "ata_chapter": "22",
    "system": "Auto Flight",
    "question": "During takeoff, below which height can the autopilot NOT be engaged?",
    "options": {
      "A": "400 ft",
      "B": "100 ft",
      "C": "30 ft",
      "D": "50 ft"
    },
    "answer": "B",
    "explanation": "At takeoff the AP cannot be engaged below 100 ft (and the aircraft must have been airborne for at least 5 s).",
    "reference": "DSC-22_30 Autopilot"
  },
  {
    "id": 12,
    "difficulty": "normal",
    "ata_chapter": "22",
    "system": "Auto Flight",
    "question": "When can AP1 and AP2 be engaged at the same time?",
    "options": {
      "A": "At any time above FL 100 for redundancy",
      "B": "Never; only one AP can be engaged at a time",
      "C": "When localizer/glide slope, roll out or go-around mode is armed or engaged",
      "D": "Only in cruise with ALT CRZ engaged"
    },
    "answer": "C",
    "explanation": "Two APs may be engaged (AP1 active, AP2 standby) when LOC/GS, roll out or go-around mode is armed or engaged. Otherwise only one AP at a time.",
    "reference": "DSC-22_30 Autopilot"
  },
  {
    "id": 13,
    "difficulty": "hard",
    "ata_chapter": "22",
    "system": "Auto Flight",
    "question": "What happens if a pilot pushes and holds one instinctive disconnect pushbutton for more than 15 s?",
    "options": {
      "A": "A/THR reconnects automatically as soon as the pushbutton is released",
      "B": "A/THR is lost for the rest of the flight, including ALPHA FLOOR, and can only be recovered at the next FMGC power-up on ground",
      "C": "Only the THR LK function is inhibited until landing",
      "D": "Both autopilots disconnect and cannot be re-engaged"
    },
    "answer": "B",
    "explanation": "Holding the instinctive disconnect pb for more than 15 s disconnects the A/THR for the remainder of the flight; all A/THR functions including ALPHA FLOOR are lost.",
    "reference": "DSC-22_30 Autothrust"
  },
  {
    "id": 14,
    "difficulty": "normal",
    "ata_chapter": "22",
    "system": "Auto Flight",
    "question": "What does a flashing amber THR LK on the FMA indicate?",
    "options": {
      "A": "Thrust is limited to IDLE because a reverser is unlocked",
      "B": "TOGA thrust is locked after an alpha-floor event",
      "C": "A/THR is armed and will become active at the next detent",
      "D": "A/THR has disconnected with the levers in the CL (or MCT) detent and thrust is frozen at its previous value until the levers are moved"
    },
    "answer": "D",
    "explanation": "Thrust Lock activates when A/THR disconnects (instinctive pb, FCU pb or failure) with levers in CL (or MCT engine-out). Moving the levers out of the detent gives manual control. TOGA LK is the alpha-floor case.",
    "reference": "DSC-22_30 Autothrust - Thrust Lock"
  },
  {
    "id": 15,
    "difficulty": "hard",
    "ata_chapter": "22",
    "system": "Auto Flight",
    "question": "When is the alpha-floor protection available?",
    "options": {
      "A": "Only in CONF 3 and CONF FULL",
      "B": "Throughout the flight, including alternate law",
      "C": "From 100 ft after takeoff until touchdown",
      "D": "From lift-off until 100 ft RA in approach"
    },
    "answer": "D",
    "explanation": "Alpha floor is available from lift-off to 100 ft RA in approach. It is lost in alternate or direct law and in engine-out with slats/flaps extended.",
    "reference": "DSC-22_40 Flight Envelope Function"
  },
  {
    "id": 16,
    "difficulty": "hard",
    "ata_chapter": "22",
    "system": "Auto Flight",
    "question": "In which configurations is the low-energy 'SPEED SPEED SPEED' warning available?",
    "options": {
      "A": "CONF 2, 3 and FULL",
      "B": "All configurations, including CONF 0",
      "C": "CONF FULL only",
      "D": "CONF 1 and above"
    },
    "answer": "A",
    "explanation": "The low-energy warning is available in CONF 2, 3 and FULL, between 100 ft and 2 000 ft RA, and is inhibited with TOGA, alpha floor, GPWS alert or in alternate/direct law.",
    "reference": "DSC-22_40 Low-Energy Warning"
  },
  {
    "id": 17,
    "difficulty": "normal",
    "ata_chapter": "22",
    "system": "Auto Flight",
    "question": "Up to which radio altitude does the FAC reactive windshear detection operate after takeoff?",
    "options": {
      "A": "1 300 ft RA",
      "B": "1 000 ft RA",
      "C": "1 500 ft RA",
      "D": "2 500 ft RA"
    },
    "answer": "A",
    "explanation": "Windshear detection works from 3 s after lift-off to 1 300 ft RA at takeoff, and from 1 300 ft to 50 ft RA at landing, with at least CONF 1.",
    "reference": "DSC-22_40 Windshear Detection Function"
  },
  {
    "id": 18,
    "difficulty": "easy",
    "ata_chapter": "22",
    "system": "Auto Flight",
    "question": "How does the FCU show that a target (for example speed) is managed by the FMGS?",
    "options": {
      "A": "The window shows dashes and the white dot next to it is lit",
      "B": "The value is shown in magenta in the window",
      "C": "The value flashes in the window",
      "D": "The value is shown and the white dot is off"
    },
    "answer": "A",
    "explanation": "Managed guidance: FCU windows show dashes and the white dots light up. Selected guidance: the number is shown and the dot is off.",
    "reference": "DSC-22_10 FCU"
  },
  {
    "id": 19,
    "difficulty": "easy",
    "ata_chapter": "23",
    "system": "Communications",
    "question": "How much recording does the cockpit voice recorder (CVR) retain?",
    "options": {
      "A": "The last 1 hour",
      "B": "The last 25 hours",
      "C": "The last 30 minutes",
      "D": "The last 2 hours"
    },
    "answer": "D",
    "explanation": "Only the last 2 h of recording are retained.",
    "reference": "DSC-23-30-10"
  },
  {
    "id": 20,
    "difficulty": "normal",
    "ata_chapter": "23",
    "system": "Communications",
    "question": "Which VHF transceiver is available in the emergency electrical configuration?",
    "options": {
      "A": "VHF 3 only",
      "B": "VHF 2 only",
      "C": "VHF 1 and VHF 2",
      "D": "VHF 1 only"
    },
    "answer": "D",
    "explanation": "Only VHF1 (and only RMP1) functions in EMER ELEC CONFIG.",
    "reference": "DSC-23-10-20"
  },
  {
    "id": 21,
    "difficulty": "normal",
    "ata_chapter": "23",
    "system": "Communications",
    "question": "If a VHF microphone is stuck in the transmit position, after how long is the transmission automatically cut off?",
    "options": {
      "A": "120 s",
      "B": "30 s",
      "C": "60 s",
      "D": "10 s"
    },
    "answer": "B",
    "explanation": "After 30 s of emission an interrupted tone sounds for 5 s and the emission is cut. The crew releases and presses the PTT again to reactivate. (60 s is the ECAM 'VHF EMITTING' threshold.)",
    "reference": "DSC-23-10-20"
  },
  {
    "id": 22,
    "difficulty": "hard",
    "ata_chapter": "23",
    "system": "Communications",
    "question": "Which statement about the HF system is correct?",
    "options": {
      "A": "HF transmission is inhibited on ground unless overridden by the GND HF DATALINK pushbutton, and HF must not be used during refueling",
      "B": "HF operates from 118.0 to 136.975 MHz",
      "C": "HF 1 remains available in the emergency electrical configuration for long-range calls",
      "D": "HF 2 is the transceiver used for data communications with the ATSU"
    },
    "answer": "A",
    "explanation": "HF is inhibited on ground (GND HF DATALINK pb can override) and must not be used during refueling. HF 1 is used for data; range is 2.8 to 24.0 MHz.",
    "reference": "DSC-23-10-20"
  },
  {
    "id": 23,
    "difficulty": "easy",
    "ata_chapter": "23",
    "system": "Communications",
    "question": "On which frequencies does the ELT transmit after an impact when ARMED?",
    "options": {
      "A": "121.5, 243 and 406 MHz",
      "B": "121.5 MHz only",
      "C": "118.0, 121.5 and 243 MHz",
      "D": "406 MHz only"
    },
    "answer": "A",
    "explanation": "In ARMED mode the ELT transmits on 121.5, 243 and 406 MHz in case of impact.",
    "reference": "DSC-23-35-10"
  },
  {
    "id": 24,
    "difficulty": "easy",
    "ata_chapter": "24",
    "system": "Electrical",
    "question": "What is the maximum output of each engine-driven generator?",
    "options": {
      "A": "5 kVA",
      "B": "115 kVA",
      "C": "60 kVA",
      "D": "90 kVA"
    },
    "answer": "D",
    "explanation": "Each engine-driven generator supplies up to 90 kVA at 115/200 V, 400 Hz. The APU generator has the same output.",
    "reference": "DSC-24-10-20"
  },
  {
    "id": 25,
    "difficulty": "easy",
    "ata_chapter": "24",
    "system": "Electrical",
    "question": "How many main batteries does the aircraft have, and what is their normal capacity?",
    "options": {
      "A": "Three batteries of 23 Ah each",
      "B": "Two batteries of 40 Ah each",
      "C": "Two batteries of 23 Ah each",
      "D": "One battery of 46 Ah"
    },
    "answer": "C",
    "explanation": "Two main batteries, 23 Ah each, permanently connected to the two hot buses, each with a Battery Charge Limiter.",
    "reference": "DSC-24-10-20"
  },
  {
    "id": 26,
    "difficulty": "normal",
    "ata_chapter": "24",
    "system": "Electrical",
    "question": "What drives the emergency generator?",
    "options": {
      "A": "The yellow electric pump",
      "B": "The RAT turbine shaft directly",
      "C": "The green hydraulic system via the PTU",
      "D": "The blue hydraulic system, through a hydraulic motor (pressurized by the RAT)"
    },
    "answer": "D",
    "explanation": "The RAT pressurizes the blue hydraulic system, which drives the 5 kVA emergency generator through a hydraulic motor.",
    "reference": "DSC-24-10-20"
  },
  {
    "id": 27,
    "difficulty": "normal",
    "ata_chapter": "24",
    "system": "Electrical",
    "question": "From which source does the static inverter produce AC power?",
    "options": {
      "A": "Battery 2",
      "B": "Both batteries in parallel",
      "C": "The DC ESS bus via the ESS TR",
      "D": "Battery 1"
    },
    "answer": "D",
    "explanation": "The static inverter converts DC from Battery 1 into 1 kVA of single-phase 115 V AC for part of the AC ESS bus. It activates automatically above 50 kt when only batteries supply the aircraft.",
    "reference": "DSC-24-10-20"
  },
  {
    "id": 28,
    "difficulty": "hard",
    "ata_chapter": "24",
    "system": "Electrical",
    "question": "Following the loss of AC BUS 1, how is DC BUS 1 recovered?",
    "options": {
      "A": "DC BUS 2 automatically supplies DC BUS 1 and DC BAT BUS after 5 s",
      "B": "The ESS TR automatically supplies DC BUS 1",
      "C": "TR 1 is automatically switched to AC BUS 2",
      "D": "DC BUS 1 stays unpowered until the crew selects BUS TIE"
    },
    "answer": "A",
    "explanation": "After AC BUS 1 failure, AC BUS 2 supplies AC ESS (and DC ESS via ESS TR), and DC BUS 2 supplies DC BUS 1 and DC BAT BUS after 5 s.",
    "reference": "DSC-24 Description - Operations"
  },
  {
    "id": 29,
    "difficulty": "normal",
    "ata_chapter": "24",
    "system": "Electrical",
    "question": "What is the priority order of the AC power sources (with EXT PWR pb ON)?",
    "options": {
      "A": "APU generator, then external power, then engine generators",
      "B": "Engine generators, then external power, then APU generator",
      "C": "Engine generators, then APU generator, then external power",
      "D": "External power, then engine generators, then APU generator"
    },
    "answer": "B",
    "explanation": "GEN 1 and 2 have priority over the APU generator and external power. External power has priority over the APU generator when EXT PWR pb is ON. Generators are never connected in parallel.",
    "reference": "DSC-24 Description - Operations"
  },
  {
    "id": 30,
    "difficulty": "hard",
    "ata_chapter": "24",
    "system": "Electrical",
    "question": "In the emergency electrical configuration on ground, what happens when the speed drops below 50 kt?",
    "options": {
      "A": "The emergency generator is automatically re-coupled",
      "B": "The static inverter disconnects and DC ESS BUS is lost",
      "C": "The DC BAT BUS is automatically connected to the batteries",
      "D": "The AC ESS BUS is shed, leading to the loss of all display units"
    },
    "answer": "D",
    "explanation": "On ground: below 100 kt the DC BAT BUS is connected to the batteries; below 50 kt the AC ESS BUS is shed, so all DUs are lost.",
    "reference": "DSC-24 Description - Operations"
  },
  {
    "id": 31,
    "difficulty": "normal",
    "ata_chapter": "24",
    "system": "Electrical",
    "question": "Which circuit breakers have red caps, and why?",
    "options": {
      "A": "The RAT C/Bs, to prevent inadvertent extension",
      "B": "The monitored C/Bs, to show they trigger an ECAM warning",
      "C": "The fuel pump C/Bs, to show they are on the hot bus",
      "D": "The wing tip brake (WTB) C/Bs, to prevent them from being reset"
    },
    "answer": "D",
    "explanation": "The WTB C/Bs have red caps to prevent them from being reset. Monitored C/Bs are green and trigger C/B TRIPPED after more than 1 min out.",
    "reference": "DSC-24-10-20"
  },
  {
    "id": 32,
    "difficulty": "hard",
    "ata_chapter": "24",
    "system": "Electrical",
    "question": "In smoke configuration (GEN 1 LINE pushbutton OFF), how are the fuel pumps supplied?",
    "options": {
      "A": "Directly from generator 1, upstream of the GEN 1 line contactor",
      "B": "From the emergency generator via the AC ESS BUS",
      "C": "From the batteries through the static inverter",
      "D": "From the APU generator via AC BUS 2"
    },
    "answer": "A",
    "explanation": "Smoke configuration is like the emergency configuration, except that the fuel pumps stay connected upstream of the GEN 1 line contactor. About 75 % of electrical equipment is shed.",
    "reference": "DSC-24 Description - Operations"
  },
  {
    "id": 33,
    "difficulty": "normal",
    "ata_chapter": "25",
    "system": "Equipment",
    "question": "Which statement about the cockpit windshield and window construction is correct?",
    "options": {
      "A": "Each of the two structural plies can sustain the pressurization loads on its own",
      "B": "The windows have no heating film; heating is by hot air",
      "C": "There is a single structural ply with a heating film",
      "D": "The outer ply is the main structural ply"
    },
    "answer": "A",
    "explanation": "Cockpit windows are fail-safe: a non-structural outer ply plus two structural plies (middle and inner), each able to sustain pressurization loads individually, and a heating film.",
    "reference": "DSC-25 Windows - Cockpit"
  },
  {
    "id": 34,
    "difficulty": "easy",
    "ata_chapter": "26",
    "system": "Fire Protection",
    "question": "How many fire extinguisher bottles are provided for each engine?",
    "options": {
      "A": "One",
      "B": "Four",
      "C": "Three",
      "D": "Two"
    },
    "answer": "D",
    "explanation": "Each engine has two extinguisher bottles with electrically operated squibs. The APU has one bottle with two squibs.",
    "reference": "DSC-26-20-10"
  },
  {
    "id": 35,
    "difficulty": "normal",
    "ata_chapter": "26",
    "system": "Fire Protection",
    "question": "Which of the following would NOT, by itself, trigger an engine fire warning?",
    "options": {
      "A": "A fire signal from one loop while the other loop is faulty",
      "B": "Fire signals from both loop A and loop B",
      "C": "A fire signal from loop A while loop B is serviceable and detects no fire",
      "D": "Breaks in both loops within 5 s of each other"
    },
    "answer": "C",
    "explanation": "A fire warning needs both loops, or one loop with the other faulty, or breaks in both loops within 5 s (flame effect), or a test.",
    "reference": "DSC-26-20-10"
  },
  {
    "id": 36,
    "difficulty": "normal",
    "ata_chapter": "26",
    "system": "Fire Protection",
    "question": "On ground, how long after the APU fire warning does the APU extinguisher discharge automatically?",
    "options": {
      "A": "10 s",
      "B": "3 s",
      "C": "30 s",
      "D": "60 s"
    },
    "answer": "B",
    "explanation": "On ground, an APU fire shuts down the APU, sounds the external horn and discharges the bottle automatically 3 s after the warning.",
    "reference": "DSC-26-20-20"
  },
  {
    "id": 37,
    "difficulty": "hard",
    "ata_chapter": "26",
    "system": "Fire Protection",
    "question": "Which of the following is NOT an action performed when the ENG FIRE pushbutton is released out?",
    "options": {
      "A": "Deactivates the IDG",
      "B": "Closes the pack flow control valve",
      "C": "Closes the low-pressure fuel valve",
      "D": "Automatically discharges the first extinguisher bottle"
    },
    "answer": "D",
    "explanation": "The ENG FIRE pb silences the aural warning, arms the squibs, closes the LP fuel valve, hydraulic fire SOV, bleed valve and pack valve, cuts FADEC power and deactivates the IDG. The agents are discharged manually.",
    "reference": "DSC-26-20-20"
  },
  {
    "id": 38,
    "difficulty": "normal",
    "ata_chapter": "26",
    "system": "Fire Protection",
    "question": "How are the forward and aft cargo compartments protected by fire extinguishing?",
    "options": {
      "A": "Two bottles for the aft compartment and one for the forward",
      "B": "One bottle per compartment",
      "C": "There is no extinguishing, only smoke detection",
      "D": "One shared bottle with a discharge head for each compartment (one nozzle FWD, two nozzles AFT)"
    },
    "answer": "D",
    "explanation": "One fire bottle supplies three nozzles (one FWD, two AFT) through two discharge heads, one for each compartment.",
    "reference": "DSC-26-50-20"
  },
  {
    "id": 39,
    "difficulty": "hard",
    "ata_chapter": "26",
    "system": "Fire Protection",
    "question": "When avionics smoke is detected, where does the amber SMOKE light come on?",
    "options": {
      "A": "On the glareshield, next to MASTER CAUT",
      "B": "On the CARGO SMOKE panel",
      "C": "On the GEN 1 LINE pushbutton of the EMER ELEC PWR panel",
      "D": "On the VENTILATION panel, in the BLOWER pushbutton"
    },
    "answer": "C",
    "explanation": "AVNCS SMOKE (more than 5 s): single chime, MASTER CAUT, ECAM caution, SMOKE light on the EMER ELEC PWR panel, and BLOWER and EXTRACT FAULT lights.",
    "reference": "DSC-26-30-20"
  },
  {
    "id": 40,
    "difficulty": "easy",
    "ata_chapter": "27",
    "system": "Flight Controls",
    "question": "Which list correctly describes the main flight control computers?",
    "options": {
      "A": "3 ELACs, 2 SECs and 2 FACs",
      "B": "2 ELACs, 3 SECs and 1 FAC",
      "C": "2 ELACs, 3 SECs and 2 FACs",
      "D": "2 ELACs, 2 SECs and 3 FACs"
    },
    "answer": "C",
    "explanation": "Seven flight control computers: 2 ELACs (elevator/aileron), 3 SECs (spoilers + standby pitch), 2 FACs (rudder). There are also 2 FCDCs.",
    "reference": "DSC-27-10-10"
  },
  {
    "id": 41,
    "difficulty": "easy",
    "ata_chapter": "27",
    "system": "Flight Controls",
    "question": "Which spoilers are used as speedbrakes?",
    "options": {
      "A": "Spoilers 3, 4 and 5",
      "B": "Spoilers 1 to 5",
      "C": "Spoilers 2, 3 and 4",
      "D": "Spoilers 1 and 2"
    },
    "answer": "C",
    "explanation": "The speedbrakes are spoilers 2, 3 and 4.",
    "reference": "DSC-27-10-20"
  },
  {
    "id": 42,
    "difficulty": "normal",
    "ata_chapter": "27",
    "system": "Flight Controls",
    "question": "In normal operation, which computer controls the elevators and the THS?",
    "options": {
      "A": "SEC 1",
      "B": "FAC 1",
      "C": "ELAC 2",
      "D": "ELAC 1"
    },
    "answer": "C",
    "explanation": "ELAC 2 normally controls pitch (green and yellow elevator jacks, THS motor No 1). If it fails, pitch control moves to ELAC 1 (blue jacks, THS motor No 2).",
    "reference": "DSC-27-10-20"
  },
  {
    "id": 43,
    "difficulty": "normal",
    "ata_chapter": "27",
    "system": "Flight Controls",
    "question": "In normal law, if the pilot holds full lateral sidestick deflection, what is the maximum bank angle?",
    "options": {
      "A": "67°",
      "B": "60°",
      "C": "33°",
      "D": "45°"
    },
    "answer": "A",
    "explanation": "Bank is limited to 67° with full stick; if released above 33° the aircraft rolls back to 33°. With AoA protection the limit is 45°, and 40° with high-speed protection.",
    "reference": "DSC-27 Normal Law - Bank Angle Protection"
  },
  {
    "id": 44,
    "difficulty": "hard",
    "ata_chapter": "27",
    "system": "Flight Controls",
    "question": "In normal law flare mode, what does the system do as the aircraft descends through 30 ft?",
    "options": {
      "A": "It begins to reduce the pitch attitude to −2° nose down over 8 s, so a gentle nose-up input is needed to flare",
      "B": "It trims the THS nose up to help the flare",
      "C": "It holds the pitch attitude memorized at 50 ft until touchdown",
      "D": "It automatically flares the aircraft in manual flight"
    },
    "answer": "A",
    "explanation": "At 50 ft the attitude is memorized and the THS freezes. From 30 ft the system progressively lowers the attitude to −2° over 8 s, so the pilot must flare.",
    "reference": "DSC-27 Normal Law - Flare Mode"
  },
  {
    "id": 45,
    "difficulty": "hard",
    "ata_chapter": "27",
    "system": "Flight Controls",
    "question": "Which of the following does NOT inhibit speedbrake extension?",
    "options": {
      "A": "Thrust levers above the MCT position",
      "B": "Flaps in CONF FULL",
      "C": "Alpha-floor activation",
      "D": "Flaps in CONF 3"
    },
    "answer": "D",
    "explanation": "Speedbrakes are inhibited with SEC 1 + SEC 3 fault, an elevator fault (spoilers 3 and 4 only), AoA protection, CONF FULL, thrust levers above MCT, or alpha floor.",
    "reference": "DSC-27-10-20"
  },
  {
    "id": 46,
    "difficulty": "normal",
    "ata_chapter": "27",
    "system": "Flight Controls",
    "question": "In CONF 1+F, at what speed do the flaps retract automatically to 0°?",
    "options": {
      "A": "210 kt",
      "B": "200 kt",
      "C": "230 kt",
      "D": "250 kt"
    },
    "answer": "A",
    "explanation": "In CONF 1+F the flaps retract automatically at 210 kt, before VFE is reached. In CONF 1 they extend to 10° automatically at 100 kt.",
    "reference": "DSC-27-30-10"
  },
  {
    "id": 47,
    "difficulty": "hard",
    "ata_chapter": "27",
    "system": "Flight Controls",
    "question": "When does the alpha/speed lock function inhibit slat retraction from position 1 to 0?",
    "options": {
      "A": "Only when alpha exceeds 8.5° and speed is below 148 kt at the same time",
      "B": "When alpha exceeds 12° or speed goes below 130 kt",
      "C": "When alpha exceeds 7.6° or speed goes below 154 kt",
      "D": "When alpha exceeds 8.5° or speed goes below 148 kt"
    },
    "answer": "D",
    "explanation": "Retraction is inhibited above 8.5° alpha or below 148 kt. The inhibition is removed when alpha is below 7.6° and speed above 154 kt.",
    "reference": "DSC-27-30-10"
  },
  {
    "id": 48,
    "difficulty": "normal",
    "ata_chapter": "27",
    "system": "Flight Controls",
    "question": "In mechanical backup, how does the pilot control the aircraft in pitch?",
    "options": {
      "A": "With cable-driven elevators from the sidesticks",
      "B": "With the manual pitch trim wheel (THS)",
      "C": "With the sidestick in direct law",
      "D": "With the rudder pedals"
    },
    "answer": "B",
    "explanation": "Mechanical backup is for a temporary complete loss of electrical power: pitch by manual THS trim, lateral by the rudder pedals. (The red FMA message MAN PITCH TRIM ONLY appears when both elevators are lost.)",
    "reference": "DSC-27-20-20"
  },
  {
    "id": 49,
    "difficulty": "normal",
    "ata_chapter": "28",
    "system": "Fuel",
    "question": "What is the total usable fuel (at 0.785 kg/l)?",
    "options": {
      "A": "About 15 600 kg (19 900 l)",
      "B": "About 23 900 kg (30 400 l)",
      "C": "About 19 000 kg (24 209 l)",
      "D": "About 12 300 kg (15 600 l)"
    },
    "answer": "C",
    "explanation": "Usable fuel: outer 2 × 691 kg, inner 2 × 5 573 kg, center 6 476 kg, total 19 004 kg (24 209 l).",
    "reference": "DSC-28-10-20"
  },
  {
    "id": 50,
    "difficulty": "easy",
    "ata_chapter": "28",
    "system": "Fuel",
    "question": "In the normal fuel feed sequence, which tank empties first?",
    "options": {
      "A": "The center tank",
      "B": "The inner wing tanks",
      "C": "All tanks empty at the same time",
      "D": "The outer wing tanks"
    },
    "answer": "A",
    "explanation": "Sequence: center tank, then inner tanks (down to 750 kg), then outer tanks transfer into the inner tanks.",
    "reference": "DSC-28-10-30"
  },
  {
    "id": 51,
    "difficulty": "normal",
    "ata_chapter": "28",
    "system": "Fuel",
    "question": "Down to what quantity does each inner tank empty before the outer tank fuel transfers into it?",
    "options": {
      "A": "300 kg",
      "B": "1 000 kg",
      "C": "500 kg",
      "D": "750 kg"
    },
    "answer": "D",
    "explanation": "Each inner tank empties to 750 kg (1 650 lb), then the outer tank fuel transfers to the inner tank. The wing tank LO LVL warning is also at 750 kg.",
    "reference": "DSC-28-10-30"
  },
  {
    "id": 52,
    "difficulty": "hard",
    "ata_chapter": "28",
    "system": "Fuel",
    "question": "When does the amber FAULT light come on in the fuel MODE SEL pushbutton?",
    "options": {
      "A": "When the center tank has more than 250 kg and a wing tank has less than 3 000 kg",
      "B": "When the center tank has more than 250 kg and the left or right wing tank has less than 5 000 kg",
      "C": "When the center tank pumps run with the slats extended",
      "D": "When the center tank has more than 500 kg and a wing tank has less than 750 kg"
    },
    "answer": "B",
    "explanation": "MODE SEL FAULT: center tank above 250 kg (550 lb) and left or right wing tank below 5 000 kg (11 000 lb).",
    "reference": "DSC-28-20"
  },
  {
    "id": 53,
    "difficulty": "normal",
    "ata_chapter": "28",
    "system": "Fuel",
    "question": "Which fuel tank is protected by the Fuel Tank Inerting System?",
    "options": {
      "A": "Only the center tank",
      "B": "Only the outer tanks and vent surge tanks",
      "C": "All tanks",
      "D": "Only the wing inner tanks"
    },
    "answer": "A",
    "explanation": "Only the center tank has high flammability exposure. The system supplies oxygen-depleted air (less than 12 % O2) with no crew action needed.",
    "reference": "DSC-28-10-90"
  },
  {
    "id": 54,
    "difficulty": "hard",
    "ata_chapter": "28",
    "system": "Fuel",
    "question": "With MODE SEL in AUTO, why can the center tank pumps stop even though the center tank still contains fuel?",
    "options": {
      "A": "The center tank pumps always stop at top of climb",
      "B": "They stop when the outer tank transfer valves open",
      "C": "They stop when the slats retract",
      "D": "IDG-cooling fuel returning to the wing tanks fills the inner tank; the pumps restart once about 500 kg have been used from the wing tanks"
    },
    "answer": "D",
    "explanation": "Fuel recirculation for IDG cooling returns fuel to the wing tanks. When the inner tank is full the CTR TK pumps stop automatically; when the underfull sensors are reached (about 500 kg used) they restart.",
    "reference": "DSC-28-10-60"
  },
  {
    "id": 55,
    "difficulty": "easy",
    "ata_chapter": "29",
    "system": "Hydraulic",
    "question": "What is the normal hydraulic system operating pressure?",
    "options": {
      "A": "3 000 PSI in all cases",
      "B": "2 000 PSI (1 500 PSI on the RAT)",
      "C": "5 000 PSI (3 000 PSI on the RAT)",
      "D": "3 000 PSI (2 500 PSI when powered by the RAT)"
    },
    "answer": "D",
    "explanation": "The three systems operate at 3 000 PSI, 2 500 PSI when powered by the RAT. Fluid cannot be transferred between systems.",
    "reference": "DSC-29-10-10"
  },
  {
    "id": 56,
    "difficulty": "easy",
    "ata_chapter": "29",
    "system": "Hydraulic",
    "question": "What pressurizes the green hydraulic system?",
    "options": {
      "A": "An electric pump",
      "B": "A pump driven by engine 2",
      "C": "The RAT",
      "D": "A pump driven by engine 1"
    },
    "answer": "D",
    "explanation": "Green: ENG 1 pump. Yellow: ENG 2 pump plus an electric pump and a hand pump. Blue: electric pump plus the RAT.",
    "reference": "DSC-29-10-20"
  },
  {
    "id": 57,
    "difficulty": "normal",
    "ata_chapter": "29",
    "system": "Hydraulic",
    "question": "When does the PTU operate automatically?",
    "options": {
      "A": "When the differential pressure between the green and yellow systems exceeds 500 PSI",
      "B": "Only when the crew selects it ON",
      "C": "When the differential pressure between green and yellow exceeds 1 000 PSI",
      "D": "When blue system pressure drops below 1 500 PSI"
    },
    "answer": "A",
    "explanation": "The bidirectional PTU works automatically when the green/yellow ΔP is above 500 PSI. It can also pressurize green on ground with the engines stopped.",
    "reference": "DSC-29-10-20"
  },
  {
    "id": 58,
    "difficulty": "normal",
    "ata_chapter": "29",
    "system": "Hydraulic",
    "question": "What is the yellow system hand pump mainly used for?",
    "options": {
      "A": "Applying the parking brake",
      "B": "Opening and closing the cargo doors when no electrical power is available",
      "C": "Stowing the RAT on ground",
      "D": "Extending the landing gear by gravity"
    },
    "answer": "B",
    "explanation": "The hand pump pressurizes the yellow system to operate the cargo doors when no electrical power is available.",
    "reference": "DSC-29-10-20"
  },
  {
    "id": 59,
    "difficulty": "hard",
    "ata_chapter": "29",
    "system": "Hydraulic",
    "question": "With the BLUE ELEC PUMP pushbutton in AUTO and AC power available, when does the blue electric pump run on ground?",
    "options": {
      "A": "Whenever AC power is available",
      "B": "Never; it only runs in flight",
      "C": "Only when both engines are running and the RAT is stowed",
      "D": "Only if one engine is running, or if BLUE PUMP OVRD is pressed on the maintenance panel"
    },
    "answer": "D",
    "explanation": "In AUTO the blue electric pump runs in flight, and on ground if one engine is running or BLUE PUMP OVRD (maintenance panel) is pressed.",
    "reference": "DSC-29-20"
  },
  {
    "id": 60,
    "difficulty": "easy",
    "ata_chapter": "30",
    "system": "Ice and Rain Protection",
    "question": "Which wing surfaces are protected by wing anti-ice?",
    "options": {
      "A": "Slats 1 and 2 of each wing",
      "B": "The flaps and the ailerons",
      "C": "The three outboard slats (3, 4 and 5) of each wing",
      "D": "All five slats of each wing"
    },
    "answer": "C",
    "explanation": "In flight, hot bleed air heats the three outboard slats (3-4-5) of each wing, through one valve per wing.",
    "reference": "DSC-30-20-10"
  },
  {
    "id": 61,
    "difficulty": "normal",
    "ata_chapter": "30",
    "system": "Ice and Rain Protection",
    "question": "What happens when WING ANTI ICE is selected ON while on ground?",
    "options": {
      "A": "The valves open until takeoff power is set",
      "B": "The valves open for a 30 s test sequence only",
      "C": "The valves stay open until the pushbutton is selected OFF",
      "D": "Nothing; wing anti-ice is inhibited on ground"
    },
    "answer": "B",
    "explanation": "On ground, wing anti-ice runs a 30 s test. If the valves stay open more than 35 s, WING A. ICE OPEN ON GND is triggered.",
    "reference": "DSC-30-20-10"
  },
  {
    "id": 62,
    "difficulty": "hard",
    "ata_chapter": "30",
    "system": "Ice and Rain Protection",
    "question": "What happens to the anti-ice valves if their electrical supply fails?",
    "options": {
      "A": "Both wing and engine anti-ice valves open",
      "B": "Both wing and engine anti-ice valves close",
      "C": "Wing anti-ice valves open; engine anti-ice valves close",
      "D": "Wing anti-ice valves close; engine anti-ice valves open"
    },
    "answer": "D",
    "explanation": "Wing anti-ice valves close if electrical power fails. Engine anti-ice valves open if electrical power fails.",
    "reference": "DSC-30-20-10 / DSC-30-30-10"
  },
  {
    "id": 63,
    "difficulty": "normal",
    "ata_chapter": "30",
    "system": "Ice and Rain Protection",
    "question": "With PROBE/WINDOW HEAT in AUTO on ground with one engine running, which probes are NOT heated?",
    "options": {
      "A": "The static ports",
      "B": "The angle-of-attack probes",
      "C": "The TAT probes",
      "D": "The pitot probes"
    },
    "answer": "C",
    "explanation": "On ground the TAT probes are not heated and pitot heating works at low level. Normal power is selected automatically in flight.",
    "reference": "DSC-30-50-10"
  },
  {
    "id": 64,
    "difficulty": "easy",
    "ata_chapter": "30",
    "system": "Ice and Rain Protection",
    "question": "How many Probe Heat Computers (PHCs) are there?",
    "options": {
      "A": "Four: one per pitot, plus one for TAT",
      "B": "Three: Captain, F/O and STBY",
      "C": "One for all probes",
      "D": "Two: Captain and F/O"
    },
    "answer": "B",
    "explanation": "Three independent PHCs control and monitor the Captain, F/O and STBY probes.",
    "reference": "DSC-30-50-10"
  },
  {
    "id": 65,
    "difficulty": "easy",
    "ata_chapter": "31",
    "system": "Indicating / Recording Systems",
    "question": "In the ECAM color code, what does AMBER mean?",
    "options": {
      "A": "Actions to be carried out or limitations",
      "B": "The item is operating normally",
      "C": "Immediate action is required",
      "D": "The crew should be aware of the configuration or failure, but no immediate action is needed"
    },
    "answer": "D",
    "explanation": "Red: immediate action. Amber: awareness, no immediate action. Green: normal. Blue: actions or limitations. White: titles and remarks. Magenta: particular messages.",
    "reference": "DSC-31-10"
  },
  {
    "id": 66,
    "difficulty": "normal",
    "ata_chapter": "31",
    "system": "Indicating / Recording Systems",
    "question": "In normal operation, which Display Management Computer drives the ECAM display units?",
    "options": {
      "A": "DMC 1",
      "B": "DMC 2",
      "C": "DMC 3",
      "D": "Each ECAM DU has its own dedicated DMC"
    },
    "answer": "A",
    "explanation": "DMC 1 drives the CAPT PFD, CAPT ND and the ECAM DUs. DMC 2 drives the F/O PFD and ND. DMC 3 is on standby. If DMC 1 fails, DMC 2 automatically drives the ECAM.",
    "reference": "DSC-31-05-50"
  },
  {
    "id": 67,
    "difficulty": "hard",
    "ata_chapter": "31",
    "system": "Indicating / Recording Systems",
    "question": "How do the Flight Warning Computers (FWCs) get the data used to generate red warnings and amber cautions?",
    "options": {
      "A": "Both only through the DMCs",
      "B": "Red warnings through the SDACs; amber cautions directly from the systems",
      "C": "Both red warnings and amber cautions through the SDACs",
      "D": "Red warnings directly from aircraft sensors or systems; amber cautions through the SDACs"
    },
    "answer": "D",
    "explanation": "FWCs get data directly from sensors or systems for red warnings, and through the SDACs for amber cautions.",
    "reference": "DSC-31-05-30"
  },
  {
    "id": 68,
    "difficulty": "easy",
    "ata_chapter": "32",
    "system": "Landing Gear",
    "question": "Which hydraulic system actuates the landing gear and gear doors?",
    "options": {
      "A": "Yellow",
      "B": "Green",
      "C": "Blue",
      "D": "Green and yellow together"
    },
    "answer": "B",
    "explanation": "The green hydraulic system actuates all gear and doors.",
    "reference": "DSC-32-10-10"
  },
  {
    "id": 69,
    "difficulty": "normal",
    "ata_chapter": "32",
    "system": "Landing Gear",
    "question": "Above what speed does a safety valve automatically cut hydraulic supply to the landing gear system?",
    "options": {
      "A": "220 kt",
      "B": "260 kt",
      "C": "280 kt",
      "D": "250 kt"
    },
    "answer": "B",
    "explanation": "Above 260 kt a safety valve cuts hydraulic supply to the gear. Below 260 kt it stays cut while the gear lever is up.",
    "reference": "DSC-32-10-10"
  },
  {
    "id": 70,
    "difficulty": "easy",
    "ata_chapter": "32",
    "system": "Landing Gear",
    "question": "How is the landing gear extended by gravity?",
    "options": {
      "A": "Pull the crank and turn it anticlockwise 5 turns",
      "B": "Pull out the gear crank and turn it clockwise 3 turns",
      "C": "Use the yellow hand pump on the maintenance panel",
      "D": "Select the gear lever down and press the EMER pushbutton"
    },
    "answer": "B",
    "explanation": "The crew pulls out the crank and turns it clockwise for 3 turns. The cutout valve then shuts off and depressurizes the gear hydraulics.",
    "reference": "DSC-32-10-40"
  },
  {
    "id": 71,
    "difficulty": "hard",
    "ata_chapter": "32",
    "system": "Landing Gear",
    "question": "Which of the following is NOT a condition for nose wheel steering to receive hydraulic pressure?",
    "options": {
      "A": "At least one engine running",
      "B": "Towing control lever in normal position",
      "C": "A/SKID & N/W STRG switch ON",
      "D": "Parking brake released"
    },
    "answer": "D",
    "explanation": "Steering needs: A/SKID & N/W STRG ON, towing lever normal, at least one engine running, and aircraft on ground.",
    "reference": "DSC-32-20-10"
  },
  {
    "id": 72,
    "difficulty": "easy",
    "ata_chapter": "32",
    "system": "Landing Gear",
    "question": "Normal braking uses the green hydraulic system. What does the alternate braking system use?",
    "options": {
      "A": "The green system through the PTU",
      "B": "The yellow hydraulic system, backed up by the hydraulic accumulator",
      "C": "The blue hydraulic system",
      "D": "Electric brakes powered by the batteries"
    },
    "answer": "B",
    "explanation": "Normal braking: green. Alternate braking: yellow, backed up by the accumulator.",
    "reference": "DSC-32-30-10"
  },
  {
    "id": 73,
    "difficulty": "hard",
    "ata_chapter": "32",
    "system": "Landing Gear",
    "question": "Which statement about the autobrake is correct?",
    "options": {
      "A": "MAX can be armed in flight for a short-runway landing",
      "B": "MAX activates on the ground spoiler extension command only above 40 kt, and at least two SECs must be operative",
      "C": "LO and MED activate at main gear touchdown, whether or not ground spoilers extend",
      "D": "The autobrake cannot be armed while the parking brake is on"
    },
    "answer": "B",
    "explanation": "LO/MED activate with the ground spoiler extension command; MAX also needs speed above 40 kt. At least two SECs are needed. MAX cannot be armed in flight. Autobrake may be armed with the parking brake on.",
    "reference": "DSC-32-30-10"
  },
  {
    "id": 74,
    "difficulty": "normal",
    "ata_chapter": "32",
    "system": "Landing Gear",
    "question": "When is the BRAKES HOT caution triggered?",
    "options": {
      "A": "When one brake temperature exceeds 500 °C",
      "B": "When one brake temperature exceeds 300 °C",
      "C": "When one brake temperature exceeds 150 °C",
      "D": "When the average brake temperature exceeds 300 °C"
    },
    "answer": "B",
    "explanation": "BRAKES HOT triggers above 300 °C and goes off when the highest brake temperature drops below 290 °C.",
    "reference": "DSC-32-30-30"
  },
  {
    "id": 75,
    "difficulty": "easy",
    "ata_chapter": "33",
    "system": "Lights",
    "question": "With the NO SMOKING selector in AUTO, when do the NO SMOKING and EXIT signs come on?",
    "options": {
      "A": "When the slats are extended",
      "B": "When cabin altitude exceeds 8 000 ft",
      "C": "When the landing gear is extended",
      "D": "When the engines are started"
    },
    "answer": "C",
    "explanation": "In AUTO, the NO SMOKING and EXIT signs come on when the landing gear is extended and go off when it is retracted.",
    "reference": "DSC-33-40-10"
  },
  {
    "id": 76,
    "difficulty": "normal",
    "ata_chapter": "33",
    "system": "Lights",
    "question": "Above what cabin altitude do the NO SMOKING, FASTEN SEAT BELT and EXIT signs come on regardless of the selector positions?",
    "options": {
      "A": "8 000 ft",
      "B": "14 000 ft",
      "C": "11 300 ft (±350 ft)",
      "D": "10 000 ft"
    },
    "answer": "C",
    "explanation": "Above 11 300 ft (±350 ft) cabin altitude the signs come on whatever the SEAT BELTS and NO SMOKING selectors (depending on CIDS/CAM programming).",
    "reference": "DSC-33-40-10"
  },
  {
    "id": 77,
    "difficulty": "easy",
    "ata_chapter": "34",
    "system": "Navigation",
    "question": "How many ADIRUs does the aircraft have?",
    "options": {
      "A": "Four",
      "B": "Two",
      "C": "One, with three channels",
      "D": "Three"
    },
    "answer": "D",
    "explanation": "Three identical ADIRUs, each with an ADR part and an IR part.",
    "reference": "DSC-34-10-10"
  },
  {
    "id": 78,
    "difficulty": "hard",
    "ata_chapter": "34",
    "system": "Navigation",
    "question": "Which probes supply ADIRU 3?",
    "options": {
      "A": "The CAPT probes",
      "B": "The STBY probes and the F/O TAT probe",
      "C": "The STBY probes and its own dedicated TAT probe",
      "D": "The STBY probes and the CAPT TAT probe"
    },
    "answer": "D",
    "explanation": "ADIRU 1 uses the CAPT probes, ADIRU 2 the F/O probes, and ADIRU 3 the STBY probes plus the CAPT TAT (there are only two TAT probes).",
    "reference": "DSC-34-10-10"
  },
  {
    "id": 79,
    "difficulty": "normal",
    "ata_chapter": "34",
    "system": "Navigation",
    "question": "Which GPWS mode gives the 'DON'T SINK' alert?",
    "options": {
      "A": "Mode 1: excessive rate of descent",
      "B": "Mode 2: excessive terrain closure rate",
      "C": "Mode 3: altitude loss after takeoff or go-around",
      "D": "Mode 5: too far below glideslope"
    },
    "answer": "C",
    "explanation": "Mode 3 triggers 'DON'T SINK' for altitude loss after takeoff or go-around. Mode 1 is 'SINK RATE' / 'PULL UP'; Mode 5 is 'GLIDESLOPE'.",
    "reference": "DSC-34-70-20"
  },
  {
    "id": 80,
    "difficulty": "hard",
    "ata_chapter": "34",
    "system": "Navigation",
    "question": "With TA/RA selected, below what height does TCAS automatically change to TA only, and below what height are all TCAS aural messages suppressed?",
    "options": {
      "A": "TA only below 1 000 ft AGL; all aural messages suppressed below 500 ft AGL",
      "B": "TA only below 500 ft AGL; all aural messages suppressed below 100 ft AGL",
      "C": "TA only below 1 500 ft AGL; all aural messages suppressed below 1 000 ft AGL",
      "D": "TA only below 2 500 ft AGL; all aural messages suppressed below 1 000 ft AGL"
    },
    "answer": "A",
    "explanation": "TCAS goes TA only automatically below 1 000 ft AGL (or with windshear, stall or GPWS alerts). All TCAS aural messages are suppressed below 500 ft AGL.",
    "reference": "DSC-34-80-10"
  },
  {
    "id": 81,
    "difficulty": "hard",
    "ata_chapter": "34",
    "system": "Navigation",
    "question": "In normal operation, how are the GPS receivers connected to the ADIRUs?",
    "options": {
      "A": "Each GPS supplies all three ADIRUs",
      "B": "GPS 1 supplies ADIRU 1 and ADIRU 3; GPS 2 supplies ADIRU 2",
      "C": "GPS 1 supplies ADIRU 1; GPS 2 supplies ADIRU 2 and ADIRU 3",
      "D": "GPS data goes only to the FMGCs, not to the ADIRUs"
    },
    "answer": "B",
    "explanation": "GPS 1 (MMR 1) supplies ADIRU 1 and 3, GPS 2 (MMR 2) supplies ADIRU 2. If ADIRU 2 fails, set ATT HDG to F/O 3 so ADIRU 3 uses MMR 2.",
    "reference": "DSC-34-15-20"
  },
  {
    "id": 82,
    "difficulty": "easy",
    "ata_chapter": "35",
    "system": "Oxygen",
    "question": "At what cabin altitude do the passenger oxygen masks drop automatically?",
    "options": {
      "A": "16 000 ft",
      "B": "14 000 ft (+250 / −750 ft)",
      "C": "11 300 ft",
      "D": "10 000 ft"
    },
    "answer": "B",
    "explanation": "Masks drop automatically above 14 000 ft (+250/−750 ft). It is 16 000 ft with HI ALT LANDING set ON.",
    "reference": "DSC-35-30-10"
  },
  {
    "id": 83,
    "difficulty": "normal",
    "ata_chapter": "35",
    "system": "Oxygen",
    "question": "For how long does a passenger chemical oxygen generator supply oxygen?",
    "options": {
      "A": "About 15 min",
      "B": "About 30 min",
      "C": "About 60 min",
      "D": "About 5 min"
    },
    "answer": "A",
    "explanation": "Oxygen flows once the passenger pulls the mask, for about 15 min until the generator is exhausted. Heat and a burning smell may be normal.",
    "reference": "DSC-35-30-10"
  },
  {
    "id": 84,
    "difficulty": "hard",
    "ata_chapter": "35",
    "system": "Oxygen",
    "question": "On the DOOR/OXY SD page, when does the crew oxygen pressure indication turn amber in flight?",
    "options": {
      "A": "When the pressure is below 1 500 PSI",
      "B": "When the pressure is below 600 PSI",
      "C": "When the pressure is below 1 000 PSI",
      "D": "When the pressure is below 300 PSI"
    },
    "answer": "D",
    "explanation": "Green at or above 600 PSI; pulses green below 600 PSI; amber below 300 PSI. On ground an amber half frame appears below 1 000 PSI.",
    "reference": "DSC-35-20-20"
  },
  {
    "id": 85,
    "difficulty": "easy",
    "ata_chapter": "36",
    "system": "Pneumatic",
    "question": "What are the three sources of high-pressure air for the pneumatic system?",
    "options": {
      "A": "Engine bleed systems, APU load compressor and LP ground connection",
      "B": "Engine bleed systems, APU load compressor and HP ground connection",
      "C": "Engine bleed systems, cabin recirculation fans and APU",
      "D": "Engine bleed systems, RAT and HP ground connection"
    },
    "answer": "B",
    "explanation": "HP air comes from the engine bleed systems, the APU load compressor and the HP ground connection, joined by the crossbleed duct.",
    "reference": "DSC-36-10-10"
  },
  {
    "id": 86,
    "difficulty": "normal",
    "ata_chapter": "36",
    "system": "Pneumatic",
    "question": "At what pressure does the engine bleed valve normally regulate delivery pressure?",
    "options": {
      "A": "45 ± 5 PSI",
      "B": "57 ± 3 PSI",
      "C": "36 ± 4 PSI",
      "D": "85 PSI"
    },
    "answer": "A",
    "explanation": "The bleed valve regulates to 45 ± 5 PSI. The HP stage is held at 36 ± 4 PSI; the overpressure valve closes above 85 PSI.",
    "reference": "DSC-36-10-20"
  },
  {
    "id": 87,
    "difficulty": "hard",
    "ata_chapter": "36",
    "system": "Pneumatic",
    "question": "What are the consequences of a single BMC failure?",
    "options": {
      "A": "The other BMC takes over all functions, including automatic closure of both bleed valves",
      "B": "Both engine bleeds are lost and the APU bleed must be used",
      "C": "The other BMC takes over the overpressure, overtemperature and wing leak warnings, but the associated FAULT light is lost and the associated bleed valve no longer closes automatically",
      "D": "The associated bleed valve closes automatically and must stay closed for the rest of the flight"
    },
    "answer": "C",
    "explanation": "The adjacent BMC still issues overpressure, overtemperature and wing leak warnings, but the FAULT light and automatic closure of the associated bleed valve are lost. ENG BLEED LEAK is lost for that engine, and APU BLEED LEAK too if BMC 1 failed.",
    "reference": "DSC-36-10-60"
  },
  {
    "id": 88,
    "difficulty": "hard",
    "ata_chapter": "36",
    "system": "Pneumatic",
    "question": "Which automatic action is specific to a LEFT wing leak, compared with a right wing leak?",
    "options": {
      "A": "The APU bleed valve closes (if open)",
      "B": "The bleed valve on the related side closes",
      "C": "The crossbleed valve closes",
      "D": "The related ENG BLEED FAULT light comes on"
    },
    "answer": "A",
    "explanation": "Any wing leak closes the related bleed valve, lights its FAULT light and closes the x-bleed (except during engine start). Only a left wing leak also closes the APU bleed valve.",
    "reference": "DSC-36-10-50"
  },
  {
    "id": 89,
    "difficulty": "easy",
    "ata_chapter": "38",
    "system": "Water / Waste",
    "question": "What is the capacity of the potable water tank?",
    "options": {
      "A": "200 l",
      "B": "300 l",
      "C": "100 l",
      "D": "170 l"
    },
    "answer": "A",
    "explanation": "Potable water is stored in a 200 l tank. The waste tank has a usable capacity of 170 l.",
    "reference": "DSC-38-10"
  },
  {
    "id": 90,
    "difficulty": "normal",
    "ata_chapter": "45",
    "system": "Maintenance System",
    "question": "In the CFDS fault classification, what is a Class 1 failure?",
    "options": {
      "A": "A fault available to maintenance only, fixed at the operator's convenience",
      "B": "A fault shown as MAINT status, to be fixed within the TSM time limit",
      "C": "A failure indicated to the crew by ECAM or another flight deck effect, which must be repaired or covered by the MEL before departure",
      "D": "A failure that only appears on the post-flight report printout"
    },
    "answer": "C",
    "explanation": "Class 1: operational consequence, shown to the crew, must be repaired or entered in the MEL. Class 2: MAINT status, fix within the TSM timescale. Class 3: no MAINT status, fix at convenience.",
    "reference": "DSC-45-10"
  },
  {
    "id": 91,
    "difficulty": "normal",
    "ata_chapter": "46",
    "system": "Information Systems",
    "question": "How is a COMPANY ALERT uplink message indicated to the crew?",
    "options": {
      "A": "A red COMPANY ALERT warning with a continuous repetitive chime",
      "B": "A steady amber COMPANY ALERT caution with a single chime",
      "C": "A green COMPANY ALERT memo that pulses for about 180 s then stays steady, with a 1 s buzzer",
      "D": "A flashing ATC MSG pushbutton only"
    },
    "answer": "C",
    "explanation": "COMPANY ALERT appears in green, pulses for 180 s then stays steady, with a buzzer for 1 s.",
    "reference": "DSC-46-60"
  },
  {
    "id": 92,
    "difficulty": "easy",
    "ata_chapter": "49",
    "system": "APU",
    "question": "When is APU AVAIL displayed?",
    "options": {
      "A": "When APU N reaches 100 %",
      "B": "When APU N is above 95 %",
      "C": "When APU N is above 50 %",
      "D": "When the APU generator line contactor closes"
    },
    "answer": "B",
    "explanation": "APU AVAIL appears in green when APU N is above 95 %. The APU bleed valve also needs N above 95 % to open.",
    "reference": "DSC-49-20"
  },
  {
    "id": 93,
    "difficulty": "normal",
    "ata_chapter": "49",
    "system": "APU",
    "question": "How is the APU supplied with fuel?",
    "options": {
      "A": "From the left fuel feed line; the APU fuel pump starts automatically if tank pump pressure is not available",
      "B": "From the right fuel feed line only",
      "C": "From the center tank through its own pump only",
      "D": "From a dedicated APU fuel tank in the tail"
    },
    "answer": "A",
    "explanation": "The APU is fed from the left fuel feed line. If pressure is not available (batteries only or pumps off), the APU FUEL PUMP starts automatically.",
    "reference": "DSC-49-10-20"
  },
  {
    "id": 94,
    "difficulty": "hard",
    "ata_chapter": "49",
    "system": "APU",
    "question": "In the electrical emergency configuration in flight, what applies to an APU start?",
    "options": {
      "A": "APU start is inhibited for 45 s, and the battery contactors close for a maximum of 3 min when the APU MASTER SW is ON",
      "B": "APU start is not possible at all in the emergency configuration",
      "C": "The battery contactors close for 45 s and the start is inhibited for 3 min",
      "D": "The APU starts immediately using the emergency generator"
    },
    "answer": "A",
    "explanation": "In electrical emergency configuration, the battery contactors close for up to 3 min when MASTER SW is ON, and in flight the APU start is inhibited for 45 s.",
    "reference": "DSC-49-40"
  },
  {
    "id": 95,
    "difficulty": "normal",
    "ata_chapter": "52",
    "system": "Doors",
    "question": "Which statement about the FWD and AFT cargo doors is correct?",
    "options": {
      "A": "They are opened electrically and can be opened from the cockpit",
      "B": "They are manually operated plug doors that open inward",
      "C": "They are opened by the yellow hydraulic system and can be opened from the outside only",
      "D": "They are opened by the green hydraulic system from inside or outside"
    },
    "answer": "C",
    "explanation": "The yellow system opens the FWD and AFT cargo doors outward and upward (hand pump available). They can only be opened from outside.",
    "reference": "DSC-52-10-40"
  },
  {
    "id": 96,
    "difficulty": "easy",
    "ata_chapter": "70",
    "system": "Power Plant",
    "question": "Which engine is described in this FCOM?",
    "options": {
      "A": "CFM LEAP-1A",
      "B": "IAE V2500",
      "C": "CFM 56-5B",
      "D": "PW1100G"
    },
    "answer": "C",
    "explanation": "The FCOM describes the CFM 56-5B high bypass turbofan (single-stage fan, 4-stage LP compressor, 9-stage HP compressor).",
    "reference": "DSC-70-10"
  },
  {
    "id": 97,
    "difficulty": "normal",
    "ata_chapter": "70",
    "system": "Power Plant",
    "question": "Above what N2 is the FADEC self-powered?",
    "options": {
      "A": "16 % N2",
      "B": "5 % N2",
      "C": "50 % N2",
      "D": "12 % N2"
    },
    "answer": "D",
    "explanation": "The FADEC has its own magnetic alternator and is self-powered above 12 % N2.",
    "reference": "DSC-70-20"
  },
  {
    "id": 98,
    "difficulty": "normal",
    "ata_chapter": "70",
    "system": "Power Plant",
    "question": "During an automatic ground start, at what N2 does ignition come on, and at what N2 is it cut off?",
    "options": {
      "A": "On at 16 % N2, off at 50 % N2",
      "B": "On at 20 % N2, off at 58 % N2",
      "C": "On at 16 % N2, off at idle",
      "D": "On at 12 % N2, off at 43 % N2"
    },
    "answer": "A",
    "explanation": "In automatic start, ignition comes on at 16 % N2 and cuts off automatically at 50 % N2.",
    "reference": "DSC-70-80-30"
  },
  {
    "id": 99,
    "difficulty": "hard",
    "ata_chapter": "70",
    "system": "Power Plant",
    "question": "During an automatic ground start, how are the igniters used?",
    "options": {
      "A": "Both igniters fire on every automatic start",
      "B": "Igniter A is always used, igniter B is a spare",
      "C": "Only one igniter, alternated by the FADEC from one flight to the next; both igniters are used if a further start attempt is needed",
      "D": "Only one igniter; the crew selects A or B with the ENG MODE selector"
    },
    "answer": "C",
    "explanation": "FADEC alternates channel A/igniter A, channel B/igniter A, channel A/igniter B, channel B/igniter B. If the automatic start fails, both igniters are energized on the second attempt.",
    "reference": "DSC-70-80-30"
  },
  {
    "id": 100,
    "difficulty": "hard",
    "ata_chapter": "70",
    "system": "Power Plant",
    "question": "Which of the following is NOT required for thrust reverser deployment?",
    "options": {
      "A": "Main gear compressed signals from the LGCIUs",
      "B": "One FADEC channel operating with its throttle reverse signal",
      "C": "A TLA reverse signal from at least one SEC",
      "D": "Both FADEC channels operative"
    },
    "answer": "D",
    "explanation": "Deployment needs one FADEC channel with its throttle reverse signal, right and left main gear compressed signals, and a TLA reverse signal from at least one SEC.",
    "reference": "DSC-70-70"
  }
];
