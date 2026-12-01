import { describe, expect, it } from 'vitest';
import { calculateExamFrequency, parentQuestion, normaliseTopic, type ExamPaper, type ExamQuestion } from './examFrequency';
const paper = (id:string, paper_code:string, tier='Higher'):ExamPaper => ({id,paper_code,tier,exam_board:'Edexcel',qualification:'GCSE Mathematics',series:'June 2024'});
const question = (id:string,paper_id:string,question_number:string, overrides:Partial<ExamQuestion>={}):ExamQuestion => ({id,paper_id,question_number,topic:'Geometry',skill:'Pythagoras',marks:2,shadow_paper_id:null,shadow_of_question_id:null,...overrides});
const scope = {examBoard:'Edexcel',qualification:'GCSE Mathematics',tier:'Higher'};
describe('exam frequency',()=>{
  it('normalises parent question references and topic aliases',()=>{
    expect(parentQuestion('Q08bi')).toBe('8');
    expect(parentQuestion('Q08a')).toBe('8');
    expect(normaliseTopic(' Geometry ')).toBe('geometry and measures');
  });
  it('counts multipart questions once but sums their marks; excludes shadows and other tiers',()=>{
    const papers=[paper('a','1H'),paper('b','2H'),paper('c','1F','Foundation')];
    const questions=[question('1','a','Q08a'),question('2','a','Q08b'),question('3','b','Q02',{skill:'Ratio'}),question('4','a','Q09',{shadow_paper_id:'shadow'}),question('5','c','Q01')];
    const result=calculateExamFrequency(papers,questions,scope);
    expect(result.paperCount).toBe(2);
    expect(result.seriesCount).toBe(1);
    expect(result.rankings[0]).toMatchObject({key:'pythagoras',paperCount:1,questionCount:1,totalMarks:4,paperFrequency:0.5,averageMarksPerPaper:2});
    expect(calculateExamFrequency(papers,questions,{...scope,calculator:'non-calculator'}).rankings[0].paperFrequency).toBe(1);
    expect(calculateExamFrequency(papers,questions,{...scope,calculator:'calculator'}).rankings[0].key).toBe('ratio');
  });
  it('returns no rankings for empty coverage',()=>{
    expect(calculateExamFrequency([paper('a','1H')],[],scope)).toEqual({paperCount:0,seriesCount:0,rankings:[]});
  });
  it('combines topic aliases and ignores repeated IDs',()=>{
    const q=question('1','a','Q01');
    const result=calculateExamFrequency([paper('a','1H')],[q,q,question('2','a','Q02',{topic:'Geometry and Measures'})],scope,'topic');
    expect(result.rankings).toHaveLength(1);
    expect(result.rankings[0]).toMatchObject({questionCount:2,totalMarks:4});
  });
});
