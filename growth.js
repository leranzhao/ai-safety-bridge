(() => {
  const figure = document.querySelector('.growth-chart');
  if (!figure) return;
  const en = document.documentElement.lang === 'en';
  const rows = Array.from(figure.querySelectorAll('li'), item => {
    const date = item.querySelector('time');
    return {date: date.textContent, day: Date.parse(date.dateTime) / 86400000,
            count: Number(item.querySelector('b').textContent)};
  });
  const end = rows.length - 1;
  if (end < 1) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','growth-plot');
  svg.setAttribute('aria-hidden','true');
  const controls = document.createElement('figcaption');
  controls.className = 'growth-controls';
  const status = document.createElement('output');
  status.setAttribute('aria-live','polite');
  controls.append(status);
  let current = end, coords = [], width = 0;
  function select(i) {
    current = (i + rows.length) % rows.length;
    const row = rows[current];
    const [x,y] = coords[current];
    const marker = svg.querySelector('.marker');
    marker.setAttribute('transform','translate('+x+' '+y+')');
    marker.querySelector('path').setAttribute('d','M0 9V'+(coords.base-y));
    const count = document.createElement('strong');
    count.textContent = row.count + (en ? ' members' : ' 人');
    status.replaceChildren(document.createTextNode(row.date),count);
  }
  for (const delta of [-1,1]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label',delta < 0 ? (en ? 'Previous date' : '上一个日期') : (en ? 'Next date' : '下一个日期'));
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
    button.onclick = () => select(current + delta);
    controls.append(button);
  }
  // Monotone cubic interpolation. Only the marked observations are recorded counts.
  function curve(points) {
    const slope = points.slice(1).map(([x,y],i) => (y-points[i][1])/(x-points[i][0]));
    const m = points.map((_,i) => {
      if (i===0 || i===end) return slope[i===0 ? 0 : end-1];
      const a=slope[i-1], b=slope[i];
      return a*b <= 0 ? 0 : 2*a*b/(a+b);
    });
    let d = 'M'+points[0];
    points.slice(1).forEach(([x,y],i) => {
      const [px,py] = points[i], dx=(x-px)/3;
      d+=' C'+[px+dx,py+m[i]*dx,x-dx,y-m[i+1]*dx,x,y];
    });
    return d;
  }
  function render() {
    width = Math.floor(figure.getBoundingClientRect().width);
    if (!width) return;
    const narrow = width < 490, height = narrow ? 216 : 268;
    const left = narrow ? 36 : 45, right = width - (narrow ? 20 : 26), base = height-31;
    const step = rows[end].count > 200 ? 100 : 50;
    const top = Math.ceil(Math.max(...rows.map(r=>r.count))/step)*step;
    const y = count => base-(base-12)*count/top;
    coords = rows.map(r=>[left+(r.day-rows[0].day)/(rows[end].day-rows[0].day)*(right-left),y(r.count)]);
    coords.base=base;
    const d=curve(coords);
    let html = '<defs><linearGradient id="sea-wash" x2="0" y2="1"><stop stop-color="#58b7ae" stop-opacity=".38"/><stop offset="1" stop-color="#8dd4ca" stop-opacity=".035"/></linearGradient></defs>';
    for(let v=0; v<top; v+=step) {
      html+='<path stroke="#c4d8d3" '+(v?'stroke-dasharray="3 5"':'')+' d="M'+left+' '+y(v)+'H'+right+'"/><text x="'+(left-12)+'" y="'+(y(v)+4)+'" text-anchor="end">'+v+'</text>';
    }
    html+='<path fill="url(#sea-wash)" d="'+d+'V'+base+'H'+left+'Z"/><path fill="none" stroke="#007975" stroke-linecap="round" stroke-width="3" d="'+d+'"/>';
    // Keep the two endpoints labelled, and allow space for text at nearby dates.
    let labelX=-Infinity;
    const gap = narrow ? 43 : 64;
    coords.forEach(([x,cy],i)=>{
      const r=rows[i];
      const labelled = i===0 || i===end || (x-labelX>=gap && right-x>=gap);
      if(labelled) {
        labelX=x;
        html+='<text class="value'+(i===end?' last':'')+'" text-anchor="middle" x="'+x+'" y="'+(cy-16)+'">'+r.count+'</text>';
        const dt=new Date(r.day*86400000);
        const date=narrow ? (dt.getUTCMonth()+1)+'/'+dt.getUTCDate() : (en ? r.date : r.date.replace(/ /g,''));
        html+='<text text-anchor="middle" x="'+x+'" y="'+(base+22)+'">'+date+'</text>';
      }
      html+='<circle cx="'+x+'" cy="'+cy+'" r="'+(narrow?3.4:4.5)+'" fill="#fdfbf5" stroke="#007975" stroke-width="2"/>';
    });
    html+='<g class="marker"><path stroke="#ba6023" stroke-dasharray="3 4"/><circle r="11" fill="#f6a254" opacity=".29"/><circle r="6" fill="#ed9149" stroke="#fffdf6" stroke-width="2"/></g>';
    svg.setAttribute('viewBox','0 0 '+width+' '+height);
    svg.innerHTML=html;
    select(current);
  }
  function pick(event) {
    const box=svg.getBoundingClientRect();
    const x=(event.clientX-box.left)*width/box.width;
    const i=coords.reduce((a,p,i)=>Math.abs(p[0]-x)<Math.abs(coords[a][0]-x)?i:a,0);
    if(i!==current) select(i);
  }
  svg.addEventListener('pointermove',pick);
  svg.addEventListener('pointerdown',pick);
  controls.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();select(current+(e.key==='ArrowLeft'?-1:1));
    }
  });
  figure.prepend(svg);
  figure.append(controls);
  render();
  figure.classList.add('is-ready');
  if (window.ResizeObserver) new ResizeObserver(()=>{if (Math.floor(figure.getBoundingClientRect().width)!==width) render()}).observe(figure);
  else window.addEventListener('resize',render);
})();
