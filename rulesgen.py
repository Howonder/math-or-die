from pathlib import Path
D=Path(__file__).resolve().parent
s=(D/'src/game.js').read_text()
(D/'rules.cjs').write_text(s[s.index('function calc'):s.index('function typeset')]+s[s.index('function shuffle'):s.index('\n',s.index('function shuffle'))]+'\n'+"""function makeDeck(bank,count=7,level=12,generate=true,enabledLevels=null){
const marathon=false,$=()=>({checked:generate});
"""+(D/'src/questions.js').read_text()+"""
return draw(count,level,enabledLevels)
}
module.exports={instance16,keys16,calc,makeDeck,simplest,matchesAnswer};
""")
