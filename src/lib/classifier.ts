import { detectEmergency } from "./emergency";
import type { ClassificationResult, Department, Urgency } from "./types";

interface DepartmentRule {
  department: Department;
  symptoms: { pattern: RegExp; label: string; weight: number }[];
  urgencyHigh: RegExp;
  urgencyMedium: RegExp;
}

const DEPARTMENT_RULES: DepartmentRule[] = [
  {
    department: "Cardiology",
    symptoms: [
      { pattern: /\b(chest pain|heart pain|angina)\b/i, label: "chest pain", weight: 3 },
      { pattern: /\b(palpitations|irregular heartbeat|arrhythmia)\b/i, label: "palpitations", weight: 2.5 },
      { pattern: /\b(heart racing|tachycardia)\b/i, label: "rapid heartbeat", weight: 2 },
      { pattern: /\b(shortness of breath).{0,40}(exertion|stairs|walking)\b/i, label: "exertional dyspnea", weight: 2 },
      { pattern: /\b(radiating).{0,20}(arm|jaw|shoulder|back)\b/i, label: "radiating pain", weight: 2.5 },
      { pattern: /\b(chest tightness|chest pressure)\b/i, label: "chest tightness", weight: 2 },
    ],
    urgencyHigh: /\b(severe|crushing|sudden|acute|intense)\b/i,
    urgencyMedium: /\b(moderate|intermittent|ongoing)\b/i,
  },
  {
    department: "Neurology",
    symptoms: [
      { pattern: /\b(migraine|severe headache|worst headache)\b/i, label: "severe headache", weight: 2.5 },
      { pattern: /\b(headache|dizziness|vertigo)\b/i, label: "headache or dizziness", weight: 2 },
      { pattern: /\b(numbness|tingling|pins and needles)\b/i, label: "sensory changes", weight: 2 },
      { pattern: /\b(vision changes|blurred vision|double vision)\b/i, label: "vision changes", weight: 2.5 },
      { pattern: /\b(weakness|paralysis|can't move)\b/i, label: "weakness", weight: 3 },
      { pattern: /\b(slurred speech|confusion|memory loss)\b/i, label: "cognitive or speech changes", weight: 3 },
      { pattern: /\b(tremor|seizure history|balance problems)\b/i, label: "neurologic symptoms", weight: 2 },
    ],
    urgencyHigh: /\b(sudden|severe|worst|new onset|can't speak|can't move)\b/i,
    urgencyMedium: /\b(persistent|worsening|recurrent)\b/i,
  },
  {
    department: "Dermatology",
    symptoms: [
      { pattern: /\b(rash|hives|urticaria)\b/i, label: "rash", weight: 2.5 },
      { pattern: /\b(itching|itchy skin|pruritus)\b/i, label: "itching", weight: 2 },
      { pattern: /\b(eczema|psoriasis|acne)\b/i, label: "chronic skin condition", weight: 2 },
      { pattern: /\b(mole|lesion|skin growth|changing spot)\b/i, label: "skin lesion", weight: 2.5 },
      { pattern: /\b(blister|scaling|dry skin|redness)\b/i, label: "skin irritation", weight: 1.5 },
    ],
    urgencyHigh: /\b(spreading rapidly|open sore|infection|fever with rash)\b/i,
    urgencyMedium: /\b(painful|swollen|oozing)\b/i,
  },
  {
    department: "Pulmonology",
    symptoms: [
      { pattern: /\b(cough|chronic cough|productive cough)\b/i, label: "cough", weight: 2 },
      { pattern: /\b(shortness of breath|breathless|dyspnea)\b/i, label: "shortness of breath", weight: 3 },
      { pattern: /\b(wheezing|asthma|bronchitis)\b/i, label: "wheezing or asthma", weight: 2.5 },
      { pattern: /\b(chest tightness).{0,30}(breath|cough)\b/i, label: "respiratory chest tightness", weight: 2 },
      { pattern: /\b(phlegm|sputum|lung pain)\b/i, label: "respiratory secretion or pain", weight: 2 },
    ],
    urgencyHigh: /\b(severe|can't breathe|cyanosis|blood in sputum)\b/i,
    urgencyMedium: /\b(wheezing|persistent|worsening)\b/i,
  },
  {
    department: "Orthopedics",
    symptoms: [
      { pattern: /\b(joint pain|knee pain|hip pain|shoulder pain)\b/i, label: "joint pain", weight: 2.5 },
      { pattern: /\b(back pain|neck pain|sciatica)\b/i, label: "spinal pain", weight: 2 },
      { pattern: /\b(fracture|broken bone|sprain|dislocation)\b/i, label: "injury", weight: 3 },
      { pattern: /\b(arthritis|stiffness|swollen joint)\b/i, label: "joint stiffness or swelling", weight: 2 },
      { pattern: /\b(muscle pain|strain|limp|can't bear weight)\b/i, label: "musculoskeletal pain", weight: 2 },
    ],
    urgencyHigh: /\b(fracture|dislocation|can't move|severe trauma|deformity)\b/i,
    urgencyMedium: /\b(swelling|limited range|injury)\b/i,
  },
  {
    department: "ENT",
    symptoms: [
      { pattern: /\b(ear pain|earache|hearing loss|tinnitus)\b/i, label: "ear symptoms", weight: 2.5 },
      { pattern: /\b(sore throat|throat pain|hoarseness)\b/i, label: "throat symptoms", weight: 2 },
      { pattern: /\b(sinus|nasal congestion|runny nose|nosebleed)\b/i, label: "nasal or sinus symptoms", weight: 2 },
      { pattern: /\b(difficulty swallowing|dysphagia)\b/i, label: "swallowing difficulty", weight: 2.5 },
      { pattern: /\b(snoring|sleep apnea)\b/i, label: "upper airway symptoms", weight: 1.5 },
    ],
    urgencyHigh: /\b(severe pain|can't swallow|airway|high fever)\b/i,
    urgencyMedium: /\b(persistent|worsening|blocked)\b/i,
  },
  {
    department: "Psychiatry",
    symptoms: [
      { pattern: /\b(depressed|depression|low mood|hopeless)\b/i, label: "depressive symptoms", weight: 2.5 },
      { pattern: /\b(anxiety|panic attacks|excessive worry)\b/i, label: "anxiety", weight: 2.5 },
      { pattern: /\b(insomnia|can't sleep|sleep problems)\b/i, label: "sleep disturbance", weight: 2 },
      { pattern: /\b(hallucinations|delusions|paranoia)\b/i, label: "psychotic symptoms", weight: 3 },
      { pattern: /\b(suicidal thoughts|self harm|self-harm)\b/i, label: "self-harm risk", weight: 3.5 },
      { pattern: /\b(bipolar|mania|mood swings|ocd|ptsd)\b/i, label: "mood or behavioral symptoms", weight: 2 },
    ],
    urgencyHigh: /\b(suicidal|self harm|can't function|psychosis)\b/i,
    urgencyMedium: /\b(severe|debilitating|panic)\b/i,
  },
  {
    department: "Gastroenterology",
    symptoms: [
      { pattern: /\b(abdominal pain|stomach pain|stomachache)\b/i, label: "abdominal pain", weight: 3 },
      { pattern: /\b(nausea|vomiting|diarrhea|constipation)\b/i, label: "GI upset", weight: 2 },
      { pattern: /\b(heartburn|acid reflux|indigestion|gerd)\b/i, label: "reflux symptoms", weight: 2 },
      { pattern: /\b(blood in stool|rectal bleeding|black stool)\b/i, label: "GI bleeding concern", weight: 3 },
      { pattern: /\b(bloated|bloating|ibs|crohn|ulcer)\b/i, label: "digestive symptoms", weight: 2 },
    ],
    urgencyHigh: /\b(severe pain|blood|persistent vomiting|dehydration)\b/i,
    urgencyMedium: /\b(worsening|fever|unable to eat)\b/i,
  },
];

function resolveUrgency(text: string, rule: DepartmentRule, score: number): Urgency {
  if (rule.urgencyHigh.test(text)) return "high";
  if (rule.urgencyMedium.test(text)) return "medium";
  if (score >= 6) return "medium";
  return "low";
}

function buildReason(department: Department, symptoms: string[]): string {
  if (symptoms.length === 0) {
    return "No specific symptom patterns matched; general evaluation recommended.";
  }
  const list = symptoms.slice(0, 4).join(", ");
  return `Based on reported symptoms (${list}), ${department} is the most appropriate specialty for initial assessment.`;
}

export function classifySymptoms(rawText: string): ClassificationResult {
  const text = rawText.trim();
  const normalized = text.toLowerCase();

  const emergency = detectEmergency(text);
  if (emergency) {
    return emergency;
  }

  const departmentScores = new Map<
    Department,
    { score: number; symptoms: Set<string>; rule: DepartmentRule }
  >();

  for (const rule of DEPARTMENT_RULES) {
    let score = 0;
    const symptoms = new Set<string>();

    for (const symptom of rule.symptoms) {
      if (symptom.pattern.test(text)) {
        score += symptom.weight;
        symptoms.add(symptom.label);
      }
    }

    if (score > 0) {
      departmentScores.set(rule.department, { score, symptoms, rule });
    }
  }

  const ranked = [...departmentScores.entries()].sort((a, b) => b[1].score - a[1].score);

  if (ranked.length === 0) {
    const vague = /\b(pain|tired|fatigue|fever|sick|unwell|not feeling well)\b/i.test(text);
    return {
      department: "General Medicine",
      urgency: vague ? "medium" : "low",
      confidence: vague ? 0.45 : 0.35,
      reason: vague
        ? "General symptoms — primary care is a good starting point."
        : "Tell us a bit more about what you feel so we can guide you better.",
      detectedSymptoms: vague ? ["general symptoms"] : [],
    };
  }

  const [topDept, top] = ranked[0];
  const secondScore = ranked[1]?.[1].score ?? 0;
  const totalScore = top.score + secondScore + 1;
  const confidence = Math.min(0.92, Math.max(0.42, top.score / totalScore));

  const detectedSymptoms = [...top.symptoms];
  const urgency = resolveUrgency(normalized, top.rule, top.score);

  if (ranked.length > 1 && secondScore / top.score > 0.75) {
    const secondDept = ranked[1][0];
    return {
      department: topDept,
      urgency,
      confidence: Math.max(0.4, confidence - 0.12),
      reason: `${buildReason(topDept, detectedSymptoms)} Multiple specialties may be relevant (${secondDept} also scored highly).`,
      detectedSymptoms,
    };
  }

  return {
    department: topDept,
    urgency,
    confidence: Math.round(confidence * 100) / 100,
    reason: buildReason(topDept, detectedSymptoms),
    detectedSymptoms,
  };
}

export function isSymptomsUnclear(text: string, result: ClassificationResult): boolean {
  return (
    result.department === "General Medicine" &&
    result.confidence < 0.5 &&
    result.detectedSymptoms.length === 0
  );
}
