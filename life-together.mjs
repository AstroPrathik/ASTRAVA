// Interpret the existing provisional matching scores, never predict outcomes.
export function lifeTogether(m,charts){
 const row=n=>m.rows.find(r=>r.name===n);
 const factor=n=>{const r=row(n);return `${n}: ${r.score}/${r.max} traditional points.`};
 const reading=(n,high,low)=>{const r=row(n);return r.score===r.max?high:r.score===0?low:'This rule gives partial points; discuss your individual expectations rather than assuming agreement.'};
 return [
 {title:'Love and emotional connection',basis:factor('Yoni'),text:reading('Yoni','This traditional rule gives full points for personal comfort.','This rule gives no points for personal comfort; it does not establish a lack of attraction.'),action:'Discuss affection, consent, privacy and emotional needs.'},
 {title:'Arguments and disagreements',basis:factor('Gana')+' '+factor('Graha Maitri'),text:reading('Gana','The traditional temperament rule gives full points.','The traditional temperament rule flags a difference worth discussing.'),action:'Agree on a cooling-off period and how to return to difficult conversations. No chart can establish how often fights will happen.'},
 {title:'Money and career',basis:factor('Bhakoot'),text:'This traditional shared-outlook factor is not a financial forecast. Income, debt and career decisions require real-world information.',action:'Share income, debts, savings goals, career plans and expectations about supporting relatives.'},
 {title:'Marriage stability',basis:`Overall traditional score: ${m.total}/36.`,text:'The matching score cannot establish how many years a marriage will last or whether separation will occur.',action:'Discuss commitment, conflict repair, boundaries and when to seek support.'},
 {title:'Children and family',basis:factor('Nadi'),text:'Traditional birth-star grouping does not establish fertility, number of children or health outcomes.',action:'Discuss whether you want children, parenting responsibilities and family expectations.'},
 {title:'Family and in-laws',basis:factor('Varna')+' '+factor('Vashya'),text:reading('Vashya','This traditional mutual-influence rule gives full points.','This traditional rule gives no points; it does not establish an unequal relationship.'),action:'Agree on living arrangements, family boundaries and shared decision-making.'},
 {title:'Your journey together',basis:'Practical planning timeline, not a planetary forecast.',text:'Before marriage: discuss values and finances. First year: establish routines. Later years: revisit career, family and savings goals together.',action:'Set a regular time to review your shared plans.'}
 ];
}
