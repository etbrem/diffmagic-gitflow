let sequence = 0;
export function createAutocomplete(input,{getSuggestions,emptyMessage='No matching suggestions.'}={}) {
 const wrapper=document.createElement('div');wrapper.className='autocomplete';
 const list=document.createElement('div');list.className='autocomplete-list';list.id=`dm-autocomplete-${++sequence}`;list.setAttribute('role','listbox');list.hidden=true;
 const status=document.createElement('div');status.className='autocomplete-status muted';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 wrapper.append(input,list,status);
 for(const [k,v] of Object.entries({'role':'combobox','aria-autocomplete':'list','aria-haspopup':'listbox','aria-controls':list.id,'aria-expanded':'false','autocomplete':'off'}))input.setAttribute(k,v);
 let state='loading',message='Loading suggestions…',items=[],active=-1;
 function close(){list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');active=-1;}
 function choose(item){if(!item)return;input.value=item.value;input.dispatchEvent(new Event('input',{bubbles:true}));close();input.focus();}
 function render(open=true){
  const q=input.value.trim().toLocaleLowerCase(),all=getSuggestions?.()||[];
  items=(Array.isArray(all)?all:[]).filter(x=>x&&typeof x.value==='string'&&typeof x.label==='string').filter(x=>!q||x.value.toLocaleLowerCase().includes(q)||x.label.toLocaleLowerCase().includes(q)).slice(0,12);
  list.replaceChildren();active=-1;
  if(items.length){items.forEach((item,i)=>{const b=document.createElement('button');b.type='button';b.className='autocomplete-option';b.id=`${list.id}-option-${i}`;b.setAttribute('role','option');b.setAttribute('aria-selected','false');const v=document.createElement('span');v.className='autocomplete-value';v.textContent=item.value;const l=document.createElement('span');l.className='autocomplete-label';l.textContent=item.label;b.append(v,l);b.addEventListener('pointerdown',e=>e.preventDefault());b.addEventListener('click',()=>choose(item));list.append(b);});status.hidden=true;status.textContent='';}
  else{status.textContent=state==='loading'?message:state==='error'?`Suggestions unavailable: ${message}`:state==='empty'?'No suggestions are available for this repository.':emptyMessage;status.hidden=false;}
  list.hidden=!open||!items.length;input.setAttribute('aria-expanded',String(!list.hidden));
 }
 function setState(s,m=''){state=s;message=m||(s==='loading'?'Loading suggestions…':'');render(!list.hidden||document.activeElement===input);}
 input.addEventListener('focus',()=>render(true));input.addEventListener('input',()=>render(true));input.addEventListener('blur',close);
 input.addEventListener('keydown',e=>{if(e.key==='Escape'){close();return;}if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(list.hidden)render(true);if(!items.length)return;e.preventDefault();active=(active+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;[...list.children].forEach((o,i)=>{o.setAttribute('aria-selected',String(i===active));if(i===active)input.setAttribute('aria-activedescendant',o.id);});}else if(e.key==='Enter'&&!list.hidden&&active>=0){e.preventDefault();choose(items[active]);}});
 return {element:wrapper,setState,refresh:()=>render(!list.hidden||document.activeElement===input)};
}
