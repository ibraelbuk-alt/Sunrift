// Sunrift • item art, crafting and storage. Slot indices 0–8 are the belt.
(() => {
  'use strict';
  const SR = window.SR = window.SR || {};
  const names = SR.names = [
    'Air', 'Grass', 'Dirt', 'Stone', 'Cobblestone', 'Sand', 'Gravel', 'Oak log',
    'Oak leaves', 'Planks', 'Glass', 'Water', 'Bedrock', 'Coal ore', 'Iron ore',
    'Gold ore', 'Diamond ore', 'Crafting table', 'Wild grass', 'Sunbell', 'Wildflower',
    'Stick', 'Berries', 'Wooden pickaxe', 'Stone pickaxe', 'Sword', 'Roast',
    'Iron pickaxe', 'Diamond pickaxe', 'Stone axe', 'Stone shovel'
  ];
  const durability = SR.durability = {23:64,24:128,25:150,27:256,28:1024,29:128,30:128};

  // The same small sprites are used by the hotbar, pack and equipped item.
  const sprites = {
    stick: [
      '            ##', '           #Lw#', '          #Lwd#', '         #Lwd#',
      '        #Lwd#', '       #Lwd#', '      #Lwd#', '     #Lwd#',
      '    #Lwd#', '   #Lwd#', '  #Lwd#', ' #Lwd#', ' #wd#', '  ##'
    ],
    pick: [
      '     #####', '    #aaabb###', '     ##abbccL#', '       ##abcc#',
      '        #w#abc#', '       #Lwd#bc#', '      #Lwd# #bc#', '     #Lwd#  #bc#',
      '    #Lwd#    #c#', '   #Lwd#     #c#', '  #Lwd#       #', ' #Lwd#', ' #wd#', '  ##'
    ],
    axe: [
      '       ####', '      #aaab# ##', '     #aaabb##L#', '     #aabbccwd#',
      '     #bbcccwd#', '      #cccwdc#', '       ##wd#bc#', '       #Lwd#bc#',
      '      #Lwd# ##', '     #Lwd#', '    #Lwd#', '   #Lwd#',
      '  #Lwd#', ' #Lwd#', ' #wd#', '  ##'
    ],
    shovel: [
      '           ####', '         ##aaab#', '        #aabbbb#', '       #aabbbbc#',
      '       #abbbbc#', '       #bbbbcc#', '        #bbcc#', '       #Lw###',
      '      #Lwd#', '     #Lwd#', '    #Lwd#', '   #Lwd#',
      '  #Lwd#', ' #Lwd#', ' #wd#', '  ##'
    ],
    sword: [
      '             ##', '            #a#', '           #ab#', '          #abc#',
      '         #abc#', '        #abc#', '       #abc#', '   ## #abc#',
      '   #g#abc#', '    #ggc#', '    #wgg#', '   #Lwd#g#', '  #Lwd# ##',
      ' #gd#', ' #g#', '  #'
    ],
    berries: [
      '', '    ###  #', '   #mnn##d# ###', '    #mmnd##nmm#', '     ##dd#nmn#',
      '   ####dd####', '  #aabb##aabb#', '  #abbbc#abbbc#', '  #bbcc#bbbcc#',
      '   #cc######c#', '    ##aabbb##', '     #abbbc#', '     #bbbcc#', '      #ccc#', '       ###'
    ],
    roast: [
      '', '        ####', '      ##Laab##', '     #LLaaabbc#', '    #Laaabbbbc#',
      '    #aaabbbbcc#', '   #aabbbbbccc#', '   #abbbbcccc#', '   #bbcccccc#',
      '    #ccccc##', '   #gv####', ' ##gv#', '#ggvv#', '#vgvv#', ' ####'
    ],
    pack: [
      '     ######', '    #LbccbL#', '  ###b####b###', ' #aaaaaaaaaaab#',
      ' #aabbbbbbbbbb#', ' #bbbg####gbbc#', '##bbcgvvvvgbcc##', '#b#cc######cc#b#',
      '#b#bbbbbbbbbb#b#', '#b#baaaaaaabc#c#', '#c#bbbgvgvbbc#c#', '#c#cbc####cbc#c#',
      '#c#cbcccccbcc#c#', ' ##cccccccccc##', '   ##########'
    ]
  };
  const spriteType = { 21:'stick', 22:'berries', 23:'pick', 24:'pick', 25:'sword', 26:'roast', 27:'pick', 28:'pick', 29:'axe', 30:'shovel', 99:'pack' };
  const artwork = Object.create(null);
  SR.itemIcon = id => {
    if (artwork[id]) return artwork[id];
    if (id > 0 && id <= 20) return artwork[id] = SR.icon(id);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 16;
    const pen = canvas.getContext('2d');
    const metals = {
      22:['#ffc0a0','#fa454e','#a22347'], 23:['#ffda86','#d99149','#8a4730'],
      24:['#cddbe5','#94a9bd','#56657c'], 25:['#ffffff','#bef1ff','#689dd0'],
      26:['#f99642','#ce5125','#883124'], 27:['#fffdec','#e5ded1','#979caf'],
      28:['#dbfffb','#35e6de','#1289af'], 29:['#e1e9f6','#94a9bd','#56657c'],
      30:['#e1e9f6','#94a9bd','#56657c'], 99:['#fbbd61','#d7853c','#995028']
    };
    const [a,b,c] = metals[id] || [];
    const palette = { '#':'#1b2434', L:'#ffdc8f', w:'#b87138', d:'#84402b', g:'#ffcf53',
      v:'#fffae4', m:'#b8ed52', n:'#48a34b', a,b,c };
    const rows = sprites[spriteType[id]] || [];
    rows.forEach((row,y) => Array.from(row).forEach((pixel,x) => {
      if (!palette[pixel]) return;
      pen.fillStyle = palette[pixel];
      pen.fillRect(x, y + ((16 - rows.length) >> 1), 1, 1);
    }));
    return artwork[id] = canvas.toDataURL();
  };

  const recipes = [
    [9,4,[[7]]], [21,4,[[9],[9]]], [17,1,[[9,9],[9,9]]], [10,4,[[5,5],[5,13]]],
    [23,1,[[9,9,9],[0,21,0],[0,21,0]]], [24,1,[[4,4,4],[0,21,0],[0,21,0]]],
    [25,1,[[4],[4],[21]]], [27,1,[[14,14,14],[0,21,0],[0,21,0]]],
    [28,1,[[16,16,16],[0,21,0],[0,21,0]]], [29,1,[[4,4],[4,21],[0,21]]],
    [30,1,[[4],[21],[21]]]
  ].map(([id,n,rows]) => {
    const needs = {};
    for (const item of rows.flat()) if (item) needs[item] = (needs[item] || 0) + 1;
    return { id,n,rows,needs,size: Math.max(rows.length, rows[0].length) };
  });
  SR.recipes = recipes;
  const cap = id => durability[id] ? 1 : 64;
  const stackOf = (id,n,d) => durability[id] ? {id,n:1,d:d ?? durability[id]} : {id,n};
  const itemName = (id,n) => n > 1 && (+id === 21 || +id === 7) ? names[id]+'s' : names[id];
  const copy = stacks => stacks.map(stack => stack ? {...stack} : null);
  const empty = n => Array(n).fill(null);
  const all = Array.from({ length:36 }, (_,i) => i);
  const bag = all.slice(9), belt = all.slice(0,9), bagFirst = bag.concat(belt);
  const icon = id => '<img draggable="false" alt="" src="' + SR.itemIcon(id) + '">';
  const badge = n => n > 1 ? '<b class="inv-count">' + n + '</b>' : '';
  function wearBar(item) {
    const max = durability[item.id];
    if (!max) return '';
    const fraction = (item.d ?? max) / max;
    const color = fraction > .5 ? '#64df7c' : fraction > .2 ? '#ffd348' : '#ff6951';
    return '<span class="inv-wear" aria-hidden="true"><i style="width:'+fraction*100+'%;background:'+color+'"></i></span>';
  }
  function itemLabel(item) {
    const max = durability[item.id];
    return names[item.id]+(max ? ' · '+(item.d ?? max)+'/'+max+' durability' : ' × '+item.n);
  }

  // Top up existing stacks before occupying empty slots. Return the unplaced count.
  function put(slots, id, count, order = all, d) {
    for (const filling of [true,false]) {
      for (const index of order) {
        const stack = slots[index];
        if (filling ? stack?.id !== id : stack) continue;
        const n = stack?.n || 0;
        const used = Math.min(cap(id) - n, count);
        if (!used) continue;
        slots[index] = stackOf(id,n+used,d);
        if (!(count -= used)) return 0;
      }
    }
    return count;
  }

  // A crafting grid is temporary. Validate every move against the packed state so
  // that close, autosave and switching stations can never discard ingredients.
  function packed(slots, grid) {
    const stored = copy(slots);
    for (const item of grid) {
      if (!item) continue;
      const left = item.home == null ? item.n : put(stored,item.id,item.n,[item.home],item.d);
      if (left && put(stored,item.id,left,bagFirst,item.d)) return null;
    }
    return stored;
  }
  function decrement(stacks, i, n) {
    if ((stacks[i].n -= n) <= 0) stacks[i] = null;
  }
  function match(grid, width) {
    let x0 = width, y0 = width, x1 = 0, y1 = 0;
    grid.forEach((item,i) => {
      if (!item) return;
      const x = i % width, y = Math.floor(i / width);
      x0 = Math.min(x0,x); y0 = Math.min(y0,y);
      x1 = Math.max(x1,x); y1 = Math.max(y1,y);
    });
    return recipes.find(recipe => recipe.rows.length === y1-y0+1 && recipe.rows[0].length === x1-x0+1 &&
      recipe.rows.every((row,y) => row.every((id,x) => id === (grid[(y+y0)*width + x+x0]?.id || 0))));
  }
  const makeStarter = () => [[23,1],[1,16],[9,16],[3,8],[10,10],[22,6],[7,4],[17,1],[25,1],[29,1]]
    .map(([id,n]) => stackOf(id,n)).concat(empty(26));

  SR.Inventory = class Inventory {
    constructor(saved, onChange = () => {}, onClose = () => {}) {
      this.slots = saved && saved.length === 36 ? saved.map(s => s ? stackOf(s.id,s.n,s.d) : null) : makeStarter();
      this.onChange = onChange;
      this.onClose = onClose;
      this.width = 2;
      this.grid = empty(4);
      this.opened = false;
      this.selection = null;
    }
    snapshot() { return packed(this.slots, this.grid); }
    add(id,n=1) {
      if (!id || !names[id] || !Number.isInteger(n) || n < 1) return n;
      const slots = copy(this.slots);
      const left = put(slots,id,n);
      if (left === n || !packed(slots,this.grid)) return n;
      this.slots = slots;
      this.changed();
      return left;
    }
    take(index,n=1) {
      if (!Number.isInteger(n) || n < 1 || !this.slots[index] || this.slots[index].n < n) return false;
      decrement(this.slots,index,n);
      this.changed();
      return true;
    }
    wear(index,amount=1) {
      const item = this.slots[index], max = durability[item?.id];
      if (!max || !Number.isInteger(amount) || amount < 1) return false;
      item.d = (item.d ?? max) - amount;
      const broken = item.d <= 0;
      if (broken) this.slots[index] = null;
      this.changed();
      return broken;
    }
    changed(message='') {
      this.selection = null;
      if (this.opened) this.render(message);
      this.onChange();
    }
    clear() {
      this.slots = this.snapshot();
      this.grid.fill(null);
      this.changed();
    }
    output() { return match(this.grid,this.width); }
    item(i) { return i < 36 ? this.slots[i] : this.grid[i-36]; }
    move(from,to,n) {
      if (from === to || !this.item(from)) return false;
      const stacks = copy(this.slots.concat(this.grid));
      const a = stacks[from], b = stacks[to];
      const send = (stack,src,dest,amount) => {
        const moved = stackOf(stack.id,amount,stack.d);
        if (dest >= 36) moved.home = src < 36 ? src : stack.home;
        return moved;
      };
      n = Math.min(n || a.n, a.n);
      if (b && (b.id !== a.id || durability[a.id])) {
        if (n !== a.n) return this.notice('Move the whole stack to swap items.');
        stacks[from] = send(b,to,from,b.n);
        stacks[to] = send(a,from,to,a.n);
      } else {
        n = Math.min(n,cap(a.id) - (b?.n || 0));
        if (n < 1) return this.notice('This stack is full.');
        if (b) b.n += n;
        else stacks[to] = send(a,from,to,n);
        decrement(stacks,from,n);
      }
      const slots = stacks.slice(0,36), grid = stacks.slice(36);
      if (!packed(slots,grid)) return this.notice('Leave room to return your ingredients.');
      this.slots = slots;
      this.grid = grid;
      this.changed();
      return true;
    }
    quick(index) {
      const item = this.item(index);
      if (!item) return;
      const order = index < 9 ? bag : index < 36 ? belt : bagFirst;
      const slots = copy(this.slots), grid = copy(this.grid);
      const count = item.n - put(slots,item.id,item.n,order,item.d);
      if (!count) return this.notice('No space in that section.');
      if (index < 36) decrement(slots,index,count);
      else decrement(grid,index-36,count);
      if (!packed(slots,grid)) return this.notice('Leave room to return your ingredients.');
      this.slots = slots;
      this.grid = grid;
      this.changed();
    }
    available(recipe,slots) {
      const count = id => slots.reduce((n,item) => n + (item?.id === +id ? item.n : 0),0);
      return Math.min(64, ...Object.keys(recipe.needs).map(id => Math.floor(count(id)/recipe.needs[id])));
    }
    fill(recipe, bulk=false) {
      if (recipe.size > this.width) return this.notice('Place a crafting table and use it to craft this.');
      const slots = this.snapshot(), grid = empty(this.grid.length);
      const sets = this.available(recipe,slots);
      if (!sets) return this.notice('Gather the listed ingredients to fill this recipe.');
      const count = bulk ? sets : 1;
      recipe.rows.forEach((row,y) => row.forEach((id,x) => {
        if (!id) return;
        let left = count;
        for (const i of bagFirst) {
          if (slots[i]?.id !== id) continue;
          const n = Math.min(left,slots[i].n);
          decrement(slots,i,n);
          if (!(left -= n)) {
            grid[y*this.width+x] = {id,n:count,home:i};
            break;
          }
        }
      }));
      this.slots = slots;
      this.grid = grid;
      this.changed('Select the result to craft ' + names[recipe.id].toLowerCase() + '.');
      return true;
    }
    craft(bulk=false) {
      const recipe = this.output();
      if (!recipe) return 0;
      // Consider a batch as one trade. The last ingredient might release the
      // only space for the result, even if a single craft would not fit.
      const sets = bulk ? Math.min(...this.grid.filter(Boolean).map(s => s.n)) : 1;
      for (let count=sets; count>0; count--) {
        const slots = copy(this.slots), grid = copy(this.grid);
        const made = recipe.n * count;
        grid.forEach((item,i) => { if (item) decrement(grid,i,count); });
        if (put(slots,recipe.id,made) || !packed(slots,grid)) continue;
        this.slots = slots;
        this.grid = grid;
        this.changed('Crafted ' + made + ' × ' + itemName(recipe.id,made) + '.');
        return made;
      }
      this.notice('Make space for the result first.');
      return 0;
    }
    notice(message) {
      if (this.opened) this.el.querySelector('.inv-info').textContent = message;
      return false;
    }
    open(table=false) {
      if (this.opened) this.close();
      this.el = document.getElementById('inventory');
      this.opened = true;
      this.width = table ? 3 : 2;
      this.grid = empty(this.width ** 2);
      this.el.hidden = false;
      this.el.classList.add('inv-active');
      this.el.oncontextmenu = e => e.preventDefault();
      this.el.onpointerdown = e => this.press(e);
      this.el.onpointermove = e => this.motion(e);
      this.el.onpointerup = e => this.release(e);
      this.el.onpointercancel = () => this.cancelDrag();
      this.el.onclick = e => {
        const button = e.target.closest('button');
        if (!button) return;
        if (button.dataset.slot != null) {
          if (!e.detail) this.select(+button.dataset.slot, false, e.shiftKey);
          return;
        }
        if (button.dataset.recipe != null) this.fill(recipes[+button.dataset.recipe],e.shiftKey);
        if (button.dataset.action === 'craft') this.craft(e.shiftKey);
        if (button.dataset.action === 'clear') this.clear();
        if (button.dataset.action === 'close') this.onClose();
      };
      this.render();
    }
    close() {
      if (!this.opened) return;
      this.cancelDrag();
      this.opened = false;
      this.el.hidden = true;
      this.el.classList.remove('inv-active');
      this.el.onpointerdown = this.el.onpointerup = this.el.onpointermove = this.el.onpointercancel = this.el.onclick = null;
      this.el.replaceChildren();
      this.clear();
    }
    select(index, right=false, shift=false) {
      const item = this.item(index), sel = this.selection;
      if (shift) {
        this.quick(index);
        return;
      }
      if (sel && sel.index !== index) {
        const repeat = right && sel.n > 1 && (!item || item.id === this.item(sel.index).id);
        if (this.move(sel.index,index,right ? 1 : sel.n) && repeat) {
          this.selection = { index:sel.index, n:sel.n-1 };
          this.markSelection();
        }
        return;
      }
      this.selection = !sel && item ? {index,n:right ? Math.ceil(item.n/2) : item.n} : null;
      this.markSelection();
    }
    markSelection() {
      const sel = this.selection;
      this.el.querySelectorAll('[data-slot]').forEach(button => {
        button.classList.toggle('inv-chosen', +button.dataset.slot === sel?.index);
      });
      this.notice(sel ? 'Moving ' + itemLabel({...this.item(sel.index),n:sel.n}) + ' · Select a slot or right-click to place one.' : this.hint());
    }
    press(e) {
      if (e.button !== 0 && e.button !== 2) return;
      const button = e.target.closest('[data-slot]');
      if (!button) {
        if (this.selection) { this.selection = null; this.markSelection(); }
        return;
      }
      e.preventDefault();
      const index = +button.dataset.slot;
      this.drag = { index, x:e.clientX, y:e.clientY, right:e.button === 2, shift:e.shiftKey };
      this.el.setPointerCapture(e.pointerId);
    }
    motion(e) {
      const d = this.drag;
      if (!d) return;
      const item = this.item(d.index);
      if (!item || d.shift) return;
      if (!d.ghost && Math.hypot(e.clientX-d.x,e.clientY-d.y) > 5) {
        d.ghost = document.createElement('span');
        d.ghost.className = 'inv-ghost';
        d.n = d.right ? Math.ceil(item.n/2) : this.selection?.index === d.index ? this.selection.n : item.n;
        d.ghost.innerHTML = icon(item.id) + badge(d.n) + wearBar(item);
        this.el.append(d.ghost);
      }
      if (d.ghost) {
        d.ghost.style.left = e.clientX+'px';
        d.ghost.style.top = e.clientY+'px';
        const over = document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]');
        if (d.over !== over) {
          d.over?.classList.remove('inv-over');
          d.over = over;
          d.over?.classList.add('inv-over');
        }
      }
    }
    cancelDrag() {
      this.drag?.ghost?.remove();
      this.drag?.over?.classList.remove('inv-over');
      this.drag = null;
    }
    release(e) {
      const d = this.drag;
      if (!d) return;
      this.cancelDrag();
      const target = document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]');
      if (!target) return;
      const dest = +target.dataset.slot;
      if (d.ghost) this.move(d.index,dest,d.n);
      else if (dest === d.index) this.select(d.index,d.right,d.shift);
    }
    hint() { return 'Drag to move  ·  Right-click to split  ·  Shift-click to move or craft in bulk'; }
    render(message='') {
      const root = this.el;
      const scroll = root.querySelector('.inv-recipes')?.scrollTop || 0;
      const slots = this.snapshot();
      const output = this.output();
      const slot = i => {
        const item = this.item(i);
        const label = item ? itemLabel(item) : 'Empty slot';
        const number = i < 9 ? '<small>'+(i+1)+'</small>' : '';
        return '<button class="inv-cell" data-slot="'+i+'" aria-label="'+label+'" title="'+label+'">'+number+
          (item ? icon(item.id) + badge(item.n) + wearBar(item) : '') + '</button>';
      };
      const recipeList = recipes.map((recipe,i) => {
        const locked = this.width < recipe.size;
        const sets = this.available(recipe,slots);
        const active = recipe === output;
        const needs = Object.keys(recipe.needs).map(id => recipe.needs[id]+' '+itemName(id,recipe.needs[id]).toLowerCase()).join(' · ');
        const title = locked ? 'Use a crafting table' : sets ? 'Fill recipe · Shift-click to fill '+sets+' sets' : 'Missing ingredients';
        return '<button class="inv-recipe'+(active ? ' inv-match' : '')+'" data-recipe="'+i+'" title="'+title+'" '+
          (locked || !sets ? 'disabled' : '')+'>'+icon(recipe.id)+'<span><strong>'+itemName(recipe.id,recipe.n)+(recipe.n>1 ? ' ×'+recipe.n : '')+
          '</strong><small>'+needs+'</small></span></button>';
      });
      if (this.width === 2) recipeList.splice(4,0,'<div class="inv-requires">Requires a crafting table</div>');
      const result = output ? icon(output.id) + badge(output.n) + wearBar(output) : '';
      const table = this.width === 3;
      root.innerHTML = '<div class="inv-panel" role="dialog" aria-modal="true" aria-label="Inventory">'+
          '<header>'+icon(table ? 17 : 99)+'<h2>'+(table ? 'Crafting table' : 'Inventory')+'</h2>'+
            '<button class="inv-close" aria-label="Close inventory" title="Close (E or Escape)" data-action="close">×</button></header>'+
          '<div class="inv-body"><div class="inv-storage">'+
            '<div class="inv-label">Crafting <span>'+this.width+' × '+this.width+'</span>'+
              '<button data-action="clear" '+(!this.grid.some(Boolean) ? 'disabled' : '')+'>Clear grid</button></div>'+
            '<div class="inv-craft"><div class="inv-grid" style="--cols:'+this.width+'">'+this.grid.map((_,i)=>slot(i+36)).join('')+'</div>'+
              '<span class="inv-arrow" aria-hidden="true"></span><button class="inv-cell inv-result" data-action="craft" '+
                (output ? 'title="Craft '+itemLabel(output)+'"' : 'disabled aria-label="Crafting result"')+'>'+result+'</button>'+
              '<div class="inv-prompt">'+(output ? '<strong>'+names[output.id]+'</strong><button data-action="craft">Craft ×'+output.n+'</button>' :
                '<strong>Choose a recipe</strong><span>Fill the grid by hand or select a recipe to add ingredients.</span>')+'</div></div>'+
            '<div class="inv-label">Backpack</div><div class="inv-grid">'+bag.map(slot).join('')+'</div>'+
            '<div class="inv-label">Hotbar</div><div class="inv-grid inv-belt">'+belt.map(slot).join('')+'</div></div>'+
            '<aside><div class="inv-label">Recipes</div><div class="inv-recipes">'+recipeList.join('')+'</div></aside></div>'+
          '<div class="inv-info" role="status"></div></div>';
      root.querySelector('.inv-recipes').scrollTop = scroll;
      this.notice(message || this.hint());
    }
  };
})();
