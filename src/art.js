// Original pixel lettering and small interface glyphs. All art is inline and works offline.
(function(S){
  const letters=[
    [11,'M2 0H10V1H11V4H7V3H4V5H9V6H11V13H10V14H1V13H0V10H4V11H7V9H2V8H0V2H1V1H2Z'],
    [11,'M0 0H4V10H5V11H6V10H7V0H11V12H10V13H9V14H2V13H1V12H0Z'],
    [12,'M0 0H4V2H5V4H6V6H7V7H8V0H12V14H8V12H7V10H6V8H5V7H4V14H0Z'],
    [11,'M0 0H9V1H10V2H11V8H10V9H9V10H10V12H11V14H7V13H6V11H5V10H4V14H0ZM4 3V7H7V3Z'],
    [6,'M0 0H6V3H5V11H6V14H0V11H1V3H0Z'],
    [10,'M0 0H10V4H4V6H9V9H4V14H0Z'],
    [12,'M0 0H12V4H8V14H4V4H0Z']
  ];
  let x=10,shapes='',details='';
  letters.forEach(([w,d],i)=>{
    shapes+='<path fill-rule="evenodd" transform="translate('+x+' 0)" d="'+d+'"/>';
    details+='<path stroke="#fffbce" stroke-width=".65" d="M'+(x+.3)+' .48h'+(w-.65)+'"/>';
    for(let j=0;j<9;j++){
      const xx=x+((j*5+i*3)%(w*2))/2,yy=(j*11+i*7)%24/2+.6;
      details+='<rect x="'+xx+'" y="'+yy+'" width="'+(j%3+1)/2+'" height=".6" fill="'+(j%3?'#87390c':'#fffbd9')+'" opacity="'+(j%3?.09:.56)+'"/>';
    }
    x+=w+1.45;
  });
  const wide=x+8.55;
  const star=(x,y,s)=>'<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M-1-4H1V-2H2V-1H4V1H2V2H1V4H-1V2H-2V1H-4V-1H-2V-2H-1Z" fill="#ffc134" stroke="#192c42" stroke-width="1.3"/><path fill="#fff4ad" d="M-.55-2.9H.55V-.55H2.9V.55H.55V2.9H-.55V.55H-2.9V-.55H-.55Z"/></g>';
  document.getElementById('wordmark').innerHTML=
    '<svg viewBox="0 -2 '+wide+' 21" xmlns="http://www.w3.org/2000/svg"><defs>'+
    '<linearGradient id="sunstone" x2="0" y2="1"><stop stop-color="#fffce9"/><stop offset=".5" stop-color="#ffedaf"/><stop offset=".5" stop-color="#ffd771"/><stop offset=".77" stop-color="#ffc34a"/><stop offset=".77" stop-color="#ffb334"/><stop offset="1" stop-color="#ff9b30"/></linearGradient>'+
    '<g id="glyphs">'+shapes+'</g><clipPath id="engrave">'+shapes+'</clipPath></defs>'+
    '<g fill="#1b2d42" stroke="#182a40" stroke-width="2.3"><use href="#glyphs" transform="translate(0 2.9)"/><use href="#glyphs" transform="translate(0 1.4)"/><use href="#glyphs"/></g>'+
    '<use href="#glyphs" transform="translate(0 2.42)" fill="#873d27"/><use href="#glyphs" transform="translate(0 1.72)" fill="#bd5223"/><use href="#glyphs" transform="translate(0 .9)" fill="#e67d23"/>'+
    '<use href="#glyphs" fill="url(#sunstone)"/><g clip-path="url(#engrave)">'+details+'</g>'+
    star(4,7,.83)+star(6.7,1.9,.31)+star(wide-4.2,6,.77)+star(wide-6.3,12,.38)+'</svg>';
  const paths={
    play:'M4 1H7V3H10V5H13V7H15V10H13V12H10V14H7V16H4Z',
    gear:'M6 0H10V2H12V1H14V3H15V5H14V6H16V10H14V11H15V13H14V15H12V14H10V16H6V14H4V15H2V13H1V11H2V10H0V6H2V5H1V3H2V1H4V2H6ZM6 5V6H5V10H6V11H10V10H11V6H10V5Z',
    chev:'M5 2H8V4H10V6H12V10H10V12H8V14H5V11H7V9H9V7H7V5H5Z',
    expand:'M0 0H6V2H2V6H0ZM10 0H16V6H14V2H10ZM0 10H2V14H6V16H0ZM14 10H16V16H10V14H14Z',
    sound:'M0 5H3V4H5V2H7V1H8V15H7V14H5V12H3V11H0ZM10 5H12V11H10ZM12 2H14V4H16V12H14V14H12V12H14V4H12Z',
    mute:'M0 5H3V4H5V2H7V1H8V15H7V14H5V12H3V11H0ZM10 5H12V7H14V5H16V7H14V9H16V11H14V9H12V11H10V9H12V7H10Z',
    heart:'M1 4H3V2H6V3H7V4H9V3H10V2H13V4H15V9H13V11H11V13H9V15H7V13H5V11H3V9H1Z',
    food:'M7 1H13V3H15V9H13V11H8V10H6V12H5V15H2V14H1V11H4V10H6V8H5V4H7Z',
    sun:'M7 0H9V3H7ZM7 13H9V16H7ZM0 7H3V9H0ZM13 7H16V9H13ZM2 2H4V4H2ZM12 2H14V4H12ZM2 12H4V14H2ZM12 12H14V14H12ZM6 4H10V5H11V6H12V10H11V11H10V12H6V11H5V10H4V6H5V5H6Z',
    moon:'M6 1H10V2H8V4H7V8H8V10H10V11H14V13H12V14H10V15H5V14H3V12H2V10H1V6H2V4H3V3H5V2H6Z'
  };
  S.glyph=name=>'<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+paths[name]+'"/></svg>';
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=S.glyph(el.dataset.icon));
  for(const [id,icon] of [['health','heart'],['hunger','food']]){
    document.getElementById(id).innerHTML=('<i>'+S.glyph(icon)+'<b>'+S.glyph(icon)+'</b></i>').repeat(10);
  }
  document.getElementById('slots').innerHTML=Array.from({length:9},(_,i)=>'<div><small>'+(i+1)+'</small><img alt=""><b></b></div>').join('');
})(SR);
