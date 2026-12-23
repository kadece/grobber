'use strict';
// Autorskie aranżacje na dwa kanały impulsowe, trójkąt i szum.
// Wartości nut w numeracji MIDI. Jedna ćwierćnuta to 8 jednostek.
const Chip = (() => {
  const hz=n=>440*2**((n-69)/12);
  const verse=[67,[66,16],[71,4],[69,4],[69,16],[67,4],[66,4],64,62,[64,16]];
  const march=(a,b,c)=>[a,[a,6],[a,2],a,[b,6],[c,2],[c,6],[a,2],[a,6],[a,2],[a,16]];
  const call=[[69,6],[67,2],[65,6],[64,2],64,57];
  const songs=[
    {title:'Dobry Jezu, a nasz Panie',bpm:60,bars:16,passes:4,
      lead:[67,65,63,62,63,65,68,67, 67,65,63,62,65,63,62,60],
      bass:[36,41,36,43,39,46,41,39,36,46,44,43,41,36,43,36],
      minor:[36,41]},
    {title:'Na cmentarzu mieszkać będę',bpm:72,bars:43,passes:2,
      lead:[...verse,0,...verse,69,69,69,[69,12],[67,4],71,69,71,66,0,67,69,71,[69,16],[67,4],[66,4],64,62,[64,16]],
      bass:[40,47,47,43,38,38,43,40,38,40,40,47,40,47,47,43,38,38,43,40,38,40,40,45,45,38,38,43,43,38,40,47,47,43,45,40,38,38,43,40,38,40,40],
      minor:[40,45,47]},
    {title:'Marsz żałobny',bpm:60,bars:40,passes:2,
      lead:[57,[57,6],[57,2],[57,16],57,[57,6],[57,2],[57,16],...march(57,60,59),...march(60,64,62),...call,...call,...march(57,60,59)],
      bass:[45,41,45,41,45,41,45,41,45,41,45,41,40,40,45,45,45,41,45,48,43,43,48,48,41,41,45,45,41,41,40,45,45,41,45,41,40,40,45,45],
      minor:[45]}
  ];
  const rate=24000;
  function render(index){
    const s=songs[index],beat=60/(s.bpm*1.5);
    const out=new Float32Array(Math.round(s.bars*s.passes*beat*rate));
    let noise=1;
    function write(at,beats,voice){
      const offset=Math.round(at*rate*beat), len=Math.round(beats*beat*rate);
      for(let j=0;j<len&&offset+j<out.length;j++){
        out[offset+j]+=voice(j/rate,j/len)*Math.min(1,j/30,(len-j)/60);
      }
    }
    function pulse(at,d,pitch,duty,gain,vibrato=false){
      const f=hz(pitch);
      write(at,d,(t,u)=>{
        const phase=(t*f+(vibrato&&t>.13?.055*Math.sin((t-.13)*33):0))%1;
        return ((phase<duty?1:0)-duty)*gain*(.5+.5*Math.exp(-t*14))*(1-u**6);
      });
    }
    function triangle(at,d,n,gain){
      write(at,d,(t,u)=>(Math.floor(32*Math.abs((t*hz(n))%1-.5))/8-1)*gain*(1-u**4));
    }
    function kit(at,kick,snare){
      if(kick)write(at,.35,t=>Math.sin(2*Math.PI*(49*t+2.7*(1-Math.exp(-45*t))))*.32*Math.exp(-21*t));
      write(at,snare?.28:.12,t=>{
        noise=(noise>>1)|(((noise^(noise>>1))&1)<<14);
        return (noise&1?1:-1)*(snare?.14:.064)*Math.exp(-t*(snare?20:52));
      });
    }
    for(let pass=0;pass<s.passes;pass++){
      let a=pass*s.bars;
      const bright=pass%2, octave=(index===2||bright)?12:0;
      for(const token of s.lead){
        const [n,d]=Array.isArray(token)?token:[token,8];
        if(n){
          const p=n+octave;
          pulse(a,d/8*.9,p,bright?.25:.5,.29,true);
          if(d>=8&&pass>0)pulse(a+d/8*.9,d/8*.09,p-12,.25,.13);
        }
        a+=d/8;
      }
      for(let i=0;i<s.bars;i++){
        const at=pass*s.bars+i,root=s.bass[i],third=s.minor.includes(root)?3:4;
        const chord=[root,root+third,root+7,root+12];
        const pattern=[[0,1,2,1],[0,2,1,2],[0,2,3,1]][index];
        for(let j=0;j<4;j++){
          const strong=j===0, off=j===2;
          const note=chord[pattern[bright?3-j:j]]+12;
          if(j||bright||i%4!==0)pulse(at+j/4,.19,note,.125,.139);
          if(strong||off||(bright&&j===3))triangle(at+j/4,strong?.41:.21,root+(off?(i%2?7:12):0),.24);
          if(j%2===0||bright||index===2)kit(at+j/4,strong&&(i%2===0||bright)||j===3&&i%4===2,strong&&i%2===1);
        }
      }
    }
    return out;
  }
  return {songs,render,rate};
})();
if(typeof module!=='undefined')module.exports=Chip;
