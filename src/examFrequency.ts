export interface ExamPaper {
  id: string;
  exam_board: string;
  qualification: string;
  tier: string;
  series: string;
  paper_code: string;
}
export interface ExamQuestion {
  id: string;
  paper_id: string;
  question_number: string;
  topic: string;
  skill: string;
  skillMemberships?: {key:string;label:string}[];
  marks: number;
  shadow_paper_id: string | null;
  shadow_of_question_id: string | null;
}
export interface FrequencyScope {
  examBoard: string;
  qualification: string;
  tier: string;
  calculator?: 'calculator' | 'non-calculator';
}
export function normaliseTopic(value: string): string {
  const key = value.trim().replace(/\s+/g, ' ').toLowerCase();
  return ({geometry: 'geometry and measures', ratio: 'ratio and proportion'} as Record<string,string>)[key] ?? key;
}
export function parentQuestion(value: string): string {
  const match = value.trim().match(/^q?\s*0*(\d+)/i);
  return match ? String(Number(match[1])) : value.trim().toLowerCase();
}
export function calculateExamFrequency(papers: ExamPaper[], questions: ExamQuestion[], scope: FrequencyScope, level: 'topic' | 'skill' = 'skill') {
  const eligible = new Map(papers.filter(p => p.exam_board === scope.examBoard && p.qualification === scope.qualification && p.tier === scope.tier && (!scope.calculator || (p.exam_board === 'Edexcel' && p.qualification === 'GCSE Mathematics' && (scope.calculator === 'non-calculator' ? /^1[FH]$/i.test(p.paper_code) : /^[23][FH]$/i.test(p.paper_code))))).map(p => [p.id,p]));
  const original = questions.filter(q => eligible.has(q.paper_id) && q.shadow_paper_id == null && q.shadow_of_question_id == null);
  // Only papers with question records contribute to the denominator.
  const represented = new Set(original.map(q => q.paper_id));
  const series = new Set([...represented].map(id => eligible.get(id)!.series));
  const groups = new Map<string,{label:string; papers:Set<string>; questions:Set<string>; marks:number}>();
  const seen = new Set<string>();
  for (const q of original) {
    if (seen.has(q.id)) continue;
    seen.add(q.id);
    const label = (level === 'topic' ? q.topic : q.skill).trim().replace(/\s+/g,' ');
    const memberships = level === 'skill' && q.skillMemberships !== undefined ? q.skillMemberships : label ? [{key:level === 'topic' ? normaliseTopic(label) : label.toLowerCase(),label:level === 'topic' ? normaliseTopic(label) : label}] : [];
    for (const {key,label} of new Map(memberships.map(m=>[m.key,m])).values()) {
    const group = groups.get(key) ?? {label:level === 'topic' ? key : label,papers:new Set<string>(),questions:new Set<string>(),marks:0};
    group.papers.add(q.paper_id);
    group.questions.add(q.paper_id + ':' + parentQuestion(q.question_number));
    group.marks += q.marks;
    groups.set(key,group);
    }
  }
  const rankings = [...groups].map(([key,g]) => ({key,label:g.label,paperCount:g.papers.size,questionCount:g.questions.size,totalMarks:g.marks,paperFrequency:g.papers.size / represented.size,averageMarksPerPaper:g.marks / represented.size})).sort((a,b)=>b.paperCount-a.paperCount || b.totalMarks-a.totalMarks || a.key.localeCompare(b.key));
  return {paperCount:represented.size,seriesCount:series.size,rankings};
}
