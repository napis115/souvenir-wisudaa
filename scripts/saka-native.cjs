'use strict';
// Only built files are changed. Reuse each site's navigation, CSS, footer and card grid.
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('cheerio');
const { renderArticleTemplate } = require('./saka-article-template.cjs');
const read = file => fs.readFileSync(file, 'utf8');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const price = item => item.public_price == null ? '' : 'Rp ' + Number(item.public_price).toLocaleString('id-ID') +
  (item.public_price_max > item.public_price ? ' – Rp ' + Number(item.public_price_max).toLocaleString('id-ID') : '');
const wa = name => 'https://wa.me/6282131087971?text=' + encodeURIComponent('Halo, saya ingin berkonsultasi tentang ' + name);
const profiles = {
  'souvenirpernikahan.web.id': ['wedding', '', 'sendok-garpu-souvenir-pernikahan', '', '.gs-blog-grid .gs-blog-card-item'],
  'hamperslebaran.biz.id': ['hampers','hampers-premium','tips-memilih-hampers-lebaran','#package-items-grid .hl-package-item','main .row .hl-card[href*="blog/"]'],
  'parcellebaran.web.id': ['parcel','parcel-korporat','parcel-lebaran-sederhana-berkelas-perusahaan','#packageGridContainer .package-grid-item','main .blog-card'],
  'goodiebag.web.id': ['goodie','goodie-bag-seminar-kanvas','tas-bespoke-untuk-koleksi-brand','#model-seri > div:has(.package-card)','#blogArticlesGrid .article-card-item'],
  'souvenirwisuda.web.id': ['wisuda','paket-boneka-wisuda','ide-souvenir-wisuda-murah-berkesan','main .card-wd:has(.card-actions)','main .blog-item'],
  'souvenirlebaran.web.id': ['lebaran','hemat','hampers-lebaran-karyawan-senior-manajemen','main .lb-card:has(.lb-card-price)','main .lb-card:has(h2 a)'],
  'totebag.my.id': ['tote','tote-bag-drill-american-sablon-1-warna','totebag-custom-malang','#catalog','main .card:has(.article-thumb)']
};
const buttons = {
  wedding:'gs-button gs-button--whatsapp', hampers:'hl-btn-wa w-100 mb-3 justify-content-center', goodie:'btn btn-warning-brand fw-bold',
  parcel:'product-btn-wa', wisuda:'btn btn-wa btn-lg w-100', lebaran:'btn btn-wa px-4 py-3', tote:'btn btn-warm btn-wa-detail'
};
function contact(kind,name) {
  return `<a class="${buttons[kind]} saka-contact" href="${esc(wa(name))}" target="_blank" rel="noopener noreferrer">Konsultasi via WhatsApp</a>`;
}
function product(kind,item) {
  const title=esc(item.name), img = item.image ? `<img src="${esc(item.image)}" alt="${title}" class="img-fluid w-100 rounded-4" style="height:auto;max-width:100%">` : '';
  const body=`<p class="saka-desc">${esc(item.description)}</p>${contact(kind,item.name)}`;
  const cat=item.category ? `<span class="small text-muted">${esc(item.category)}</span>` : '';
  const amount=price(item) || 'Hubungi kami untuk informasi harga';
  const parts={
    hampers:[`<div class="hl-product-gallery"><div class="hl-product-main-img" id="main-img">${img}</div></div>`,
      `<div class="hl-product-info">${cat}<h1 class="hl-heading" id="product-name">${title}</h1><p class="hl-product-price">${amount}</p>${body}</div>`],
    parcel:[`<div class="product-gallery-sticky"><div class="product-main-view">${img}</div></div>`,
      `<div class="product-brief-card">${cat}<h1 class="h2 fw-bold text-navy-900 mb-2">${title}</h1><div class="product-price-block"><span class="product-current-price">${amount}</span></div>${body}</div>`],
    goodie:[`<div class="rounded-4 overflow-hidden border shadow-sm bg-white">${img}</div>`,
      `<h1 class="section-title font-serif text-navy mb-2" id="product-detail-title">${title}</h1><table class="table table-striped"><tbody>${cat?'<tr><th>Kategori</th><td>'+cat+'</td></tr>':''}<tr><th>Harga</th><td>${amount}</td></tr></tbody></table>${body}`],
    wisuda:[img,`<div class="card-wd"><div class="card-wd-body p-4">${cat}<h1 class="h3">${title}</h1><p class="price">${amount}</p>${body}</div></div>`],
    lebaran:[`<div class="lb-package-gallery">${img.replace('img-fluid','lb-package-gallery-main img-fluid')}</div>`,
      `${cat}<h1 class="display-6 fw-bold mb-2">${title}</h1><p class="lb-card-price">${amount}</p>${body}`],
    tote:[`<div class="detail-gallery-card"><div class="detail-gallery-img-wrap">${img}</div></div>`,
      `<div class="detail-content-clean">${cat}<h1 class="product-main-title">${title}</h1><ul class="detail-specs-list"><li><span class="spec-label">Harga</span><span class="spec-val">${amount}</span></li></ul>${body}</div>`]
  }[kind];
  const left=['lebaran','tote','goodie'].includes(kind)?5:kind==='wisuda'?7:6;
  const cls={hampers:'hl-section',parcel:'product-detail-hero',tote:'product-detail-hero',wisuda:'section',goodie:'section-padding'}[kind] || '';
  return `<section class="${cls} py-4"><div class="container"><div class="row g-4 align-items-start">${img?'<div class="col-lg-'+left+'">'+parts[0]+'</div>':''}<div class="col-lg-${img?12-left:12}">${parts[1]}</div></div></div></section>`;
}

function detail(root,site,kind,ref,slug,item,blog) {
  const folder=blog?'blog':site.products;
  const canonical='https://'+site.domain+'/'+folder+'/'+slug;
  const name=blog?item.title:item.name;
  const $=load(read(path.join(root,folder,ref+'.html')));
  const main=$('main').first();
  if (!main.length) throw Error('Template tidak memiliki main: '+ref);
  $('title,meta[name=description],meta[name=keywords],meta[name=author],meta[property],meta[itemprop],meta[name^="twitter"],link[rel=canonical],link[rel=alternate],link[as=image],script[type="application/ld+json"],base').remove();
  $('body > .breadcrumb-nav,body > .site-breadcrumb,body > .container:has(.breadcrumb),body > .modal,body > .lb-sticky-wa-bar,body > script:not([src])').remove();
  $('body > script[src]').each((_,el)=>{if (/product-detail|detail-produk/.test($(el).attr('src'))) $(el).remove();});
  const crumbs=`<nav class="${kind==='wedding'?'gs-container gs-breadcrumb':'container small py-3'}" aria-label="Breadcrumb"><a href="/">Beranda</a> / <a href="/${blog?'blog':site.products}">${blog?'Blog':'Katalog'}</a> / <span aria-current="page">${esc(name)}</span></nav>`;
  let html;
  if (blog) {
    const template=item.template || {intro:item.content||'',blocks:[],published_at:item.published_at};
    const view=load(renderArticleTemplate(site,canonical,{...item,template}));
    $('head').append(view('head').children('title,meta[name=description],meta[property],link,script').toString());
    const a=view('article');
    a.find('header').first().addClass({wedding:'gs-article__header',hampers:'hl-page-header hl-page-header--article',parcel:'page-header-simple',lebaran:'lb-article-header',tote:'article-header',goodie:'mb-4 text-center'}[kind]||'mb-4');
    a.find('h1').addClass({wedding:'gs-article__title',hampers:'hl-heading',goodie:'section-title mb-3',lebaran:'fw-bold'}[kind]||'mb-3');
    a.find('figure').first().addClass({wedding:'gs-article__cover',parcel:'article-image-figure',tote:'article-material-figure'}[kind]||'mb-4');
    a.find('.article-body').addClass({wedding:'gs-article__body',hampers:'hl-article-body',goodie:'article-content mt-4',lebaran:'lb-article-body',parcel:'content-body'}[kind]||'');
    if(kind==='wedding'){
      a.find('table').addClass('gs-article__table');a.find('.saka-summary').addClass('gs-article__key-takeaway');
      a.find('.saka-toc').addClass('gs-article__toc');
    }
    a.find('.saka-cta a').addClass(buttons[kind]);
    if(!a.find('.saka-cta a').length) a.append('<div class="my-4">'+contact(kind,name)+'</div>');
    let after='';
    if(kind==='hampers'){
      const cta=a.find('.saka-cta,.my-4:has(.saka-contact)').first().addClass('hl-info-box');
      const author=a.find('.saka-author').addClass('hl-author-bio');
      const links=a.find('.saka-related');
      after=cta.toString()+links.toString()+author.toString();
      cta.remove();author.remove();links.remove();
    }
    const cls={wedding:'gs-article',wisuda:'prose mx-auto',lebaran:'lb-blog-container lb-article-doc',parcel:'section-py',goodie:'article-detail-container',tote:'col-lg-8 mx-auto',hampers:'hl-article-body'}[kind];
    html=`<section class="${kind==='wedding'?'gs-section gs-article-section':'py-4'}"><div class="${kind==='wedding'?'gs-container':'container'}"><div class="${kind==='hampers'?'col-lg-8 mx-auto':''}"><article class="${cls} saka-story">${a.html()}</article>${after}</div></div></section>`;
  } else {
    const desc=String(item.description||name).slice(0,160);
    const schema={'@context':'https://schema.org','@type':'Product',name,url:canonical,description:desc};
    if(item.image) schema.image=new URL(item.image,canonical).href;
    if(item.public_price!=null) schema.offers={'@type':'Offer',price:item.public_price,priceCurrency:'IDR',url:canonical};
    $('head').append(`<title>${esc(name)} | ${esc(site.name)}</title><link rel="canonical" href="${canonical}"><meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(name)}"><meta property="og:url" content="${canonical}"><script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>`);
    if(schema.image) $('head').append(`<meta property="og:image" content="${esc(schema.image)}">`);
    html=product(kind,item);
  }
  main.html(crumbs+html);
  if (!blog && slug.startsWith('uji-saka-')) {
    $('meta[name="robots"],script[type="application/ld+json"]').remove();
    $('head').append('<meta name="robots" content="noindex,follow">');
    $('main a[href*="wa.me"],main a[href*="whatsapp"],main [data-wa],body > a[href*="wa.me"]').remove();
  }
  $('body > a[href*="wa.me"],body > a[href*="whatsapp"]').attr('href',wa(name)).removeAttr('data-wa');
  main.find('a[data-wa]').removeAttr('data-wa');
  $('.dropdown-item.active').removeClass('active').removeAttr('aria-current');
  $('head').append(`<style>
    main{overflow-wrap:anywhere}.saka-desc,.saka-story .article-body>p{white-space:pre-line}
    .saka-story{max-width:860px;margin-inline:auto}.saka-story figure{margin:1.5rem 0}
    .saka-story figure img{width:100%;height:auto;border-radius:12px}
    .saka-story .saka-byline,.saka-author{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:.9rem}
    .saka-byline img,.saka-author img{width:44px;height:44px;border-radius:50%}
    .saka-story table{width:100%;border-collapse:collapse}.saka-story td,.saka-story th{padding:.65rem;border:1px solid #8886}
    .saka-story .saka-box,.saka-story .saka-toc,.saka-story details{padding:1rem;margin:1.25rem 0;background:#8881;border-radius:10px}
    .saka-story h2{margin-top:1.6rem}.saka-story summary{cursor:pointer;font-weight:bold}
    .saka-story .saka-byline{margin:1rem 0}.saka-story .saka-author{margin-top:2rem}.saka-story figcaption{text-align:center}.saka-story .saka-cta{margin-block:2rem}
  </style>`);
  return $.html();
}

const cards = '.gs-blog-card,.hl-card,.hl-blog-featured,.hl-spec-card,.package-card-v3,.package-card,.blog-card,.card-wd,.lb-card,.card,.article-card,.product-card';
function updateCard($,node,fields,url,isNew) {
  const name=fields.title ?? fields.name;
  const text=fields.excerpt ?? fields.description;
  const amount=price(fields);
  const heading=node.find('h2,h3,h4,.hl-card__title,.hl-blog-featured__title,.product-title,.card-v3-title').first();
  if(!isNew && fields.title && !fields.image && text==null && heading.text().trim()===name)return;
  if(name!=null) {
    node.find('a[href*="wa.me"],a[href*="whatsapp"]').attr('href',wa(name)).removeAttr('data-wa');
    const link=heading.find('a').first();
    (link.length?link:heading).text(name);
    node.find('img').first().attr('alt',name);
    if(isNew)node.find('[aria-label]').removeAttr('aria-label');
  }
  if(text!=null) {
    node.find('.gs-blog-card__excerpt,.hl-card__desc,.card-desc,.card-text,.blog-card-excerpt,.blog-card-body p,.lb-card-body p,.card-v3-desc,.card-v3-description,.hl-blog-featured__desc').first().text(text);
    node.find('.lb-card-features').empty().append('<li>'+esc(text)+'</li>');
    if(isNew)node.find('p').not('.price,.hl-card__price,.hl-card__category,.card-v3-price,.product-price').first().text(text);
  }
  if(fields.image) {
    node.find('source').remove();
    node.find('img').first().removeAttr('srcset sizes').attr('src',fields.image);
  } else if(isNew)node.find('picture,img').remove();
  if(amount) {
    const target=node.find('.price,.hl-card__price,.lb-card-price,.card-v3-price,.product-price,.card-v3-price-current,.price-current').first();
    if(target.length)target.text(amount);
    else heading.after('<strong class="saka-price">'+esc(amount)+'</strong>');
  }
  if(isNew) {
    node.removeAttr('id hidden data-date data-gs-animate');
    node.find('[id]').removeAttr('id');
    node.find('.gs-blog-card__badge-new,.card-v3-header,.badge,.blog-meta,.hl-meta,.article-meta,.lb-card-body>.mt-auto,.gs-blog-card__meta,.package-card-body>div:first-child,.gs-blog-card__badge,.card-v3-features,.card-v3-footer,.card-v3-specs').filter((_,el)=>!$(el).find('a[href*="hemat"]').length).remove();
    node.find('.hl-card__category,.lb-badge,.article-category,.blog-card-body>span,.card-wd-body .badge').text(fields.category || (fields.title?'Artikel':'Produk'));
    node.find('time').remove();
    node.find('a').addBack('a').each((_,el)=>{
      const a=$(el);
      if(/wa\.me|whatsapp/.test(a.attr('href')||''))a.attr('href',wa(name));
      else a.attr('href',url);
    });
    node.find('[data-category]').addBack('[data-category]').attr('data-category',fields.category||'');
    const date=fields.template?.published_at || fields.published_at;
    if(date) node.attr('data-date',date.slice(0,10));
    if(!node.find('a').addBack('a').length)heading.wrapInner('<a href="'+url+'"></a>');
  }
  node.find('[data-quickview]').each((_,el)=>{
    const v=$(el);
    for(const [k,value] of Object.entries({title:name,price:amount,img:fields.image,desc:text,url,wa:name?'Halo, saya ingin memesan '+name:null}))
      if(value)v.attr('data-'+k,value);
    if(isNew)v.removeAttr('data-old-price data-cat data-badge');
  });
}
function insertCard($,kind,selector,fields,url,blog) {
  let original=$(selector).first();
  if(!original.length)throw Error('Grid tidak ditemukan: '+selector);
  if((['hampers','parcel'].includes(kind)&&blog) || (kind==='wisuda'&&!blog)||kind==='lebaran')original=original.parent();
  const card=original.clone();
  if(kind==='parcel'&&!blog) {
    card.html(`<div class="package-card-v3"><a class="card-v3-img-wrap" href="${url}"><img class="img-fluid w-100" alt=""></a><div class="card-v3-body"><h3 class="card-v3-title"><a href="${url}"></a></h3><p class="card-v3-desc"></p><div class="card-v3-price"></div><a class="btn btn-outline-primary" href="${url}">Lihat Detail</a> ${contact(kind,fields.name)}</div></div>`);
    card.removeAttr('data-category data-cat data-package-category');
  }
  if(kind==='lebaran' && !blog)card.find('.mt-auto').removeClass('mt-auto');
  if(kind==='wisuda'&&blog)card.find('.text-secondary.small,.badge,.small.text-muted,div.p-3:has(.price)').remove();
  updateCard($,card,fields,url,true);
  if (!blog && url.includes('/uji-saka-')) {
    card.find('a[href*="wa.me"],a[href*="whatsapp"],[data-wa],[data-quickview]').remove();
  }
  original.before(card);
}

function toteCatalog(output,products,edits,deleted) {
  const file=path.join(output,'assets/js/catalog-data.js');
  const src=read(file), start=src.indexOf('[',src.indexOf('window.TOTEBAG_CATALOG =')), end=src.indexOf('];',start)+1;
  const entries=JSON.parse(src.slice(start,end)).filter(item=>!deleted.includes(item.id));
  function apply(item,fields) {
    if(fields.name)item.name=fields.name;
    if(fields.category)item.category=fields.category;
    if(fields.image)item.img=fields.image;
    if(fields.description!=null)item.desc=fields.description;
    if(price(fields))item.price=price(fields);
    return item;
  }
  for(const item of entries)if(edits[item.id])apply(item,edits[item.id]);
  for(const [id,fields] of Object.entries(products))entries.unshift(apply({id,category:'Custom',moq:'Hubungi kami',fitur:[]},fields));
  if(Object.keys(products).length || Object.keys(edits).length || deleted.length)
    fs.writeFileSync(file,src.slice(0,start)+JSON.stringify(entries,null,2).replaceAll('<','\\u003c')+src.slice(end));
}
function render(root,output,site,manifest) {
  // Written only by the build, never inferred from a dashboard request.
  const commit = process.env.VERCEL_GIT_COMMIT_SHA;
  if (/^[0-9a-f]{40}$/.test(commit || '')) {
    fs.writeFileSync(path.join(output, 'saka-release.json'), JSON.stringify({commit}));
  }
  const [kind,pRef,aRef,pSel,aSel]=profiles[site.domain];
  const edits={};
  if(kind!=='wedding')for(const file of fs.readdirSync(path.join(output,site.products))) {
    if(!file.endsWith('.html'))continue;
    const tag=read(path.join(output,site.products,file)).match(/<meta name="saka-product-edit" content="([A-Za-z0-9+/=]+)">/);
    if(tag)edits[file.slice(0,-5)]=JSON.parse(Buffer.from(tag[1],'base64').toString('utf8'));
  }
  if(kind==='tote')toteCatalog(output,manifest.products,edits,manifest.deletedProducts||[]);
  for(const blog of [false,true]) {
    if(kind==='wedding'&&!blog)continue;
    const folder=blog?'blog':site.products;
    const records=Object.entries(blog?manifest.articles:manifest.products);
    const changes=blog?(manifest.articleEdits||{}):edits;
    const deleted=manifest[blog?'deletedArticles':'deletedProducts']||[];
    for(const [slug,item] of records) {
      const html=detail(root,site,kind,blog?aRef:pRef,slug,item,blog);
      fs.writeFileSync(path.join(output,folder,slug+'.html'),html);
    }
    if(kind==='wedding' && (records.length || deleted.length || Object.keys(changes).length)) {
      const file=path.join(output,'penulis.html');
      const $=load(read(file));
      const grid=$('#gs-author-articles-grid');
      for(const [slug,item] of records) {
        const photo=item.image?`<img loading="lazy" src="${esc(item.image)}" alt="${esc(item.title)}">`:'';
        grid.prepend(`<a href="/blog/${slug}" class="gs-author-post-card"><div class="gs-author-post-thumb">${photo}</div><div class="gs-author-post-body"><h4 class="gs-author-post-title">${esc(item.title)}</h4></div></a>`);
      }
      for(const [slug,item] of Object.entries(changes)){
        const card=grid.find('a[href="/blog/'+slug+'"]');
        if(item.title)card.find('h4').text(item.title);
        if(item.image)card.find('img').removeAttr('srcset').attr('src',item.image);
      }
      const total=grid.children('a').length;
      $('#gs-author-stat-articles').text(total);
      $('.gs-articles-all-link__text').text('Lihat Semua '+total+' Artikel');
      fs.writeFileSync(file,$.html());
      if(records.length)fs.appendFileSync(path.join(output,'llms.txt'),'\n'+records.map(([slug,item])=>`- [${item.title.replace(/[\r\n\[\]]/g,' ')}](https://${site.domain}/blog/${slug})`).join('\n')+'\n');
    }
    if(!records.length&&!Object.keys(changes).length&&!deleted.length)continue;
    const files=new Set([blog?site.blog:site.catalog,folder+'.html',folder+'/index.html','index.html']);
    for(const rel of files) {
      const file=path.join(output,rel);
      if(!fs.existsSync(file))continue;
      const $=load(read(file));let changed=false;
      for(const [slug,fields] of Object.entries(changes)){
        if(deleted.includes(slug))continue;
        const url='/'+folder+'/'+slug;
        $('main a[href]').each((_,el)=>{
          const a=$(el),href=a.attr('href').split(/[?#]/)[0].replace(/\.html$|\/$/,'');
          if(href.split('/').pop()!==slug || (!href.includes(folder+'/') && !rel.startsWith(folder+'/')))return;
          const card=a.closest(cards);
          if(!card.length||card.attr('data-saka-updated'))return;
          const before=card.html();
          updateCard($,card,fields,url,false);
          changed ||= before!==card.html();
          card.attr('data-saka-updated','1');
        });
      }
      $('[data-saka-updated]').removeAttr('data-saka-updated');
      if(records.length&&rel!=='index.html') {
        const selector=blog?aSel:pSel;
        if(!$(selector).length && rel!==(blog?site.blog:site.catalog))continue;
        if(kind==='tote'&&!blog) {
          const grid=$('<div class="product-grid mb-4" id="saka-products"></div>');
          for(const [slug,item] of records.reverse())grid.append(`<a class="product-card" data-cat="${esc(item.category||'Custom')}" href="/produk/${slug}"><div class="product-thumb">${item.image?'<img src="'+esc(item.image)+'" alt="'+esc(item.name)+'">':''}</div><div class="product-title">${esc(item.name)}</div><div class="product-price">${price(item)}</div></a>`);
          $('#grid').before(grid);
        } else for(const [slug,item] of records)insertCard($,kind,selector,item,'/'+folder+'/'+slug,blog);
        changed=true;
      }
      if(kind==='wedding' && rel==='blog.html'){
        const total=$(aSel).length;
        $('#gs-blog-count').text(`Menampilkan ${Math.min(6,total)} dari ${total} artikel`);
        const schema=$('script[type="application/ld+json"]');
        schema.each((_,el)=>{
          const data=JSON.parse($(el).text());
          const entries=data['@graph'] || [data];
          const blog=entries.find(item=>Array.isArray(item.blogPost));
          if(!blog)return;
          for(const [slug,item] of records)blog.blogPost.unshift({'@type':'BlogPosting',headline:item.title,url:'https://'+site.domain+'/blog/'+slug});
          $(el).text(JSON.stringify(data).replaceAll('<','\\u003c'));
        });
        changed=true;
      }
      if(changed)fs.writeFileSync(file,$.html());
    }
  }
}
module.exports={render};
