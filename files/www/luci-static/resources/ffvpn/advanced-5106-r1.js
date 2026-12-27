'use strict';
'require baseclass';
'require ffvpn.i18n-5106-r1 as i18n';

var t=i18n.t;

function field(label,input){
 return E('label',{'class':'ff-setting-field'},[E('span',{},t(label)),input]);
}
function text(value,type){
 return E('input',{type:type||'text',value:value==null?'':value,autocomplete:'off',dir:'ltr'});
}
function toggle(enabled){
 var input=E('input',{type:'checkbox'});input.checked=!!enabled;return input;
}
function list(values){
 return E('textarea',{rows:5,dir:'ltr'},(values||[]).join('\n'));
}
function lines(input){
 return input.value.split('\n').map(function(line){return line.trim();}).filter(Boolean);
}

return baseclass.extend({
 render:function(panel,cfg,ui){
  function save(label,edit,confirm){
   return ui.button(label,function(anchor){
    if(confirm&&!confirm())return;
    return ui.save(edit).then(function(){ui.note(t('Saved'),false,anchor);});
   });
  }
  function grid(fields){return E('div',{'class':'ff-connection-grid'},fields);}
  function actions(children){return E('div',{'class':'ff-actions'},children);}

  var enabled=toggle(cfg.network.upstream_proxy_enabled);
  var proxy=text(cfg.network.upstream_proxy), user=text(cfg.network.upstream_proxy_username), password=text(cfg.network.upstream_proxy_password,'password');
  var kind=ui.select([['','Automatic'],['socks5','SOCKS5'],['http','HTTP CONNECT']],cfg.network.upstream_proxy_type||'',function(){});
  var edge=text(cfg.network.edge);
  var proxyResult=E('pre',{'class':'ff-details',hidden:true,dir:'ltr',role:'status'});
  var ech=ui.select([['on','Automatic'],['require','Require ECH'],['off','Off']],cfg.network.api_relay_ech||'on',function(){});
  var echSource=text(cfg.network.api_relay_ech_config);
  var connectionCard=ui.card('Upstream proxy and relay',[
   E('p',{},t('The upstream proxy carries the core connection to Mozilla. HTTP/3 uses HTTP/2 while this proxy is active.')),
   grid([field('Enable upstream proxy',enabled),field('Upstream proxy type',kind),field('Proxy address (host:port)',proxy),
    field('Proxy username',user),field('Proxy password',password),field('Mozilla edge IP or CIDR',edge),
    field('Relay ECH',ech),field('Relay ECH hostname or key',echSource)]),
   actions([save('Save connection settings',function(latest){
    var network=latest.network;
    network.upstream_proxy_enabled=enabled.checked;
    network.upstream_proxy_type=kind.value;
    network.upstream_proxy=proxy.value.trim();
    network.upstream_proxy_username=user.value;
    network.upstream_proxy_password=password.value;
    network.edge=edge.value.trim();
    network.api_relay_ech=ech.value;
    network.api_relay_ech_config=echSource.value.trim();
   }),ui.button('Test upstream proxy',function(){
    proxyResult.hidden=false;
    proxyResult.textContent=t('Testing upstream proxy…');
    return ui.write('/upstream-proxy/test',{
     type:kind.value,address:proxy.value.trim(),username:user.value,password:password.value
    }).then(function(r){
     proxyResult.textContent=[t(r.ok?'Upstream proxy test passed':'Upstream proxy test failed'),
      (r.kinds||[]).join(', '),r.ip,r.country,r.ms!=null?r.ms+' ms':'',r.stage].filter(Boolean).join(' · ');
    }).catch(function(e){
     proxyResult.textContent=t('Upstream proxy test failed');
     throw e;
    });
   }),ui.button('Reset connection settings',function(){
    if(!window.confirm(t('Restore the default connection and DNS settings?')))return;
    return ui.reset();
   })]),proxyResult
  ]);
  panel.appendChild(connectionCard);

  var warpStatus=ui.read('/warp');
  warpStatus.then(function(warp){
   if(!warp.available||!connectionCard.isConnected)return;
   var network=cfg.network;
   var mode=ui.select([['off','Off'],['auto','Automatic fallback'],['always','Always via WARP'],['only','WARP only']],
    network.warp_only?'only':!network.warp_enabled?'off':network.warp_always?'always':'auto',function(){});
   var supportsAdvanced=Array.isArray(warp.ways);
   var sni=text(network.warp_sni), endpoint=text(network.warp_endpoint);
   sni.setAttribute('list','ffvpn-warp-sni');
   sni.placeholder=t('Automatic');
   endpoint.placeholder=t('Automatic');
   var sniList=E('datalist',{id:'ffvpn-warp-sni'},(warp.sni_names||[]).map(function(name){
    return E('option',{value:name});
   }));
   var mtu=text(network.warp_mtu||'','number');
   mtu.min=576;
   mtu.max=1500;
   mtu.placeholder='1280';
   var choices={
    warp_way:['sni','plain','fragment','fragment-fine'],
    warp_ip:['v4','v6','both'],
    warp_scan:['turbo','balanced','thorough','verified','ironclad'],
    warp_fingerprint:['chrome','firefox'],
    warp_transport:['h3'],
    warp_noize:['off','light','firewall','balanced','gfw','aggressive']
   };
   var labels={warp_way:'WARP handshake mode',warp_ip:'WARP gateway IP version',
    warp_scan:'WARP scan mode',warp_fingerprint:'TLS fingerprint',
    warp_transport:'WARP transport',warp_noize:'QUIC noise profile'};
   var names={sni:'SNI',plain:'Plain',fragment:'Fragment', 'fragment-fine':'Fine fragmentation',
    v4:'IPv4',v6:'IPv6',both:'IPv4 and IPv6',h3:'HTTP/3',off:'Off'};
   var options={};
   var advancedFields=Object.keys(choices).map(function(key){
    var values=choices[key];
    if(key==='warp_way'&&warp.ways&&warp.ways.length)values=warp.ways;
    options[key]=ui.select([['',key==='warp_transport'?'HTTP/2':'Automatic']].concat(values.map(function(value){
     return [value,names[value]||value];
    })),network[key]||'',function(){});
    return field(labels[key],options[key]);
   });
   var warping=E('p',{role:'status'}), warpLog=E('pre',{'class':'ff-details',dir:'ltr'});
   function showWarp(info){
    warping.textContent=[t(info.starting?'WARP is starting':info.ready?'WARP is ready':'WARP is idle'),info.sni].filter(Boolean).join(' · ');
    warpLog.textContent=(info.lines||[]).join('\n');
   }
   function readWarp(){return ui.read('/warp').then(showWarp);}
   showWarp(warp);
   panel.insertBefore(ui.card('WARP',[
    grid([field('WARP mode',mode)]),warping,
    E('details',{hidden:!supportsAdvanced},[E('summary',{},t('Advanced WARP settings')),
     grid([field('WARP server name (SNI)',sni),sniList,field('WARP gateway (IP:port)',endpoint),
      field('WARP tunnel MTU',mtu)].concat(advancedFields)),
     E('p',{'class':'mk-muted'},t('QUIC noise applies to HTTP/3. An empty WARP MTU uses 1280 bytes.'))]),
    actions([save('Save WARP settings',function(latest){
     if(mtu.value&&!mtu.checkValidity())throw new Error(t('WARP MTU must be between 576 and 1500.'));
     latest.network.warp_enabled=mode.value!=='off';
     latest.network.warp_always=mode.value==='always';
     latest.network.warp_only=mode.value==='only';
     if(!supportsAdvanced)return;
     latest.network.warp_sni=sni.value.trim();
     latest.network.warp_endpoint=endpoint.value.trim();
     latest.network.warp_mtu=Number(mtu.value);
     Object.keys(options).forEach(function(key){latest.network[key]=options[key].value;});
    },function(){return mode.value!=='only'||window.confirm(t('Route traffic through WARP alone?'));}),
    ui.button('Test WARP',function(anchor){
     return (supportsAdvanced?ui.job(anchor,'warp'):ui.write('/warp/test')).then(function(r){
      if(!r)return;
      ui.note([t(r.ok?'WARP test passed':'WARP test failed'),r.ip,r.colo_city||r.colo,r.country,
       r.ms?r.ms+' ms':'',r.error].filter(Boolean).join(' · '),!r.ok,anchor);
      return readWarp();
     });
    }),ui.button('Refresh WARP status',readWarp),ui.button('Clear WARP log',function(){
     return ui.write('/warp/clear').then(readWarp);
    })]),
    E('details',{},[E('summary',{},t('WARP log')),warpLog])
   ]),connectionCard.nextSibling);
  }).catch(function(e){if(connectionCard.isConnected)ui.note(e.message,true,connectionCard);});

  var servers=list(cfg.dns.servers), fallback=toggle(cfg.dns.fallback_to_system), dnsResult=E('pre',{'class':'ff-details',hidden:true,dir:'ltr'});
  panel.appendChild(ui.card('Core DNS',[
   E('p',{},t('Enter one DNS server per line. Use https:// for DoH, tls:// for DoT, or an IP address for plain DNS. An empty list uses the router resolver.')),
   grid([field('DNS servers',servers),field('Fall back to router DNS',fallback)]),
   actions([save('Save DNS settings',function(latest){
    latest.dns.servers=lines(servers);
    latest.dns.fallback_to_system=fallback.checked;
   }),ui.button('Test DNS',function(){
    return ui.write('/dns/test',{servers:lines(servers)}).then(function(r){
     if(!Array.isArray(r.results))throw new Error(t('Could not test DNS.'));
     dnsResult.hidden=false;
     dnsResult.textContent=(r.results||[]).map(function(item){
      var core=item.error||(item.addrs||[]).join(', ');
      var system=item.system_error||(item.system_addrs||[]).join(', ');
      return [item.host,t('Core DNS')+' · '+core+' · '+item.ms+' ms',
       t('Router DNS')+' · '+system+' · '+item.system_ms+' ms',
       item.filtered?t('Possible DNS filtering detected'):''].filter(Boolean).join('\n');
     }).join('\n\n');
    });
   })]),dnsResult
  ]));

  var routing=cfg.routing, routeEnabled=toggle(routing.enabled), resolve=toggle(routing.resolve_domains);
  var direct=list(routing.direct), block=list(routing.block), forced=list(routing.proxy);
  var customWarp=list(routing.warp), warpPorts=toggle(routing.warp_other_ports);
  var services={telegram:'Telegram',instagram:'Instagram',whatsapp:'WhatsApp',youtube:'YouTube'};
  var warpServices={};
  var warpFields=Object.keys(services).map(function(key){
   warpServices[key]=toggle((routing.warp_services||[]).indexOf(key)>=0);
   return field(services[key],warpServices[key]);
  });
  var warpRules=E('details',{hidden:true},[E('summary',{},t('WARP routing')),
   grid(warpFields.concat([field('Custom WARP rules',customWarp),field('Use WARP for ports Mozilla does not support',warpPorts)]))]);
  warpStatus.then(function(warp){warpRules.hidden=!warp.available||!Array.isArray(warp.ways);}).catch(function(){});
  var region=ui.select([['','Private networks'],['ir','Iran'],['cn','China'],['ru','Russia'],
   ['af','Afghanistan'],['tr','Turkey'],['id','Indonesia'],['br','Brazil']],routing.region,function(){});
  var geoSite=text(routing.geosite_url,'url'), geoIP=text(routing.geoip_url,'url'), interval=text(routing.update_interval);
  var routeTarget=text(''), routeResult=E('pre',{'class':'ff-details',hidden:true,dir:'ltr'}), routeState=E('p',{role:'status'});
  var routeCard=ui.card('Split routing',[
   E('p',{},t('Proxy rules take priority over other lists. Enter one domain, IP address, CIDR, geosite or geoip rule per line.')),
   grid([field('Enable split routing',routeEnabled),field('Direct routing region',region),field('Resolve domains for IP rules',resolve),
    field('Always through the proxy',forced),field('Direct rules',direct),field('Block rules',block),
    field('GeoSite list URL',geoSite),field('GeoIP list URL',geoIP),field('List refresh interval',interval)]),warpRules,
   actions([ui.button('Save routing settings',function(anchor){
    return ui.save(function(latest){
     Object.assign(latest.routing,{enabled:routeEnabled.checked,region:region.value,resolve_domains:resolve.checked,
      direct:lines(direct),block:lines(block),proxy:lines(forced),geosite_url:geoSite.value.trim(),geoip_url:geoIP.value.trim(),update_interval:interval.value.trim()});
     if(!warpRules.hidden){
      latest.routing.warp=lines(customWarp);
      latest.routing.warp_services=Object.keys(warpServices).filter(function(key){return warpServices[key].checked;});
      latest.routing.warp_other_ports=warpPorts.checked;
     }
    }).then(function(){
     ui.note(t('Saved'),false,anchor);
     return refreshRouting(true);
    });
   }),ui.button('Refresh routing lists',function(){
    return ui.write('/routing/update/start').then(function(r){
     if(!r.updating)throw new Error(t('Could not start the list refresh.'));
     return refreshRouting(false);
    });
   })]),routeState,
   actions([field('Destination to test',routeTarget),ui.button('Test route',function(){
    return ui.write('/routing/test',{target:routeTarget.value.trim()}).then(function(r){
     if(!r.route)throw new Error(t('Could not test the route.'));
     routeResult.hidden=false;
     var routeLabels={direct:'Direct route',proxy:'Mozilla tunnel',warp:'WARP',block:'Blocked route'};
     routeResult.textContent=[t(routeLabels[r.route]||r.route),r.rule,r.resolved,r.note,
      r.port_refused?t('Mozilla does not carry this port.'):''].filter(Boolean).join('\n');
    });
   })]),routeResult
  ]);
  var refreshTimer;
  function refreshRouting(syncRules){
   window.clearTimeout(refreshTimer);
   return ui.read('/routing').then(function(r){
    if(!routeCard.isConnected)return;
    if(!r||typeof r.enabled!=='boolean')throw new Error(r&&r.error||t('Could not read the routing status.'));
    if(syncRules)direct.value=(r.direct||[]).join('\n');
    var missing=r.missing_tags||[];
    routeState.textContent=r.updating?t('Downloading routing lists'):[r.last_error||r.error||r.summary,
     missing.length?t('Missing routing tags')+' · '+missing.join(', '):''].filter(Boolean).join(' · ');
    if(r.updating)refreshTimer=window.setTimeout(function(){
     if(routeCard.isConnected)refreshRouting(false).catch(function(e){ui.note(e.message,true,routeState);});
    },2000);
   });
  }
  panel.appendChild(routeCard);
  refreshRouting(false).catch(function(e){ui.note(e.message,true,routeState);});

  var quota=text(cfg.accounts.switch_threshold_percent,'number'), idle=text(cfg.proxy.idle_sleep);
  var upstream=text(cfg.proxy.upstream_connections,'number'), max=text(cfg.proxy.max_connections,'number'), verbose=toggle(cfg.logging.verbose);
  panel.appendChild(ui.card('Connection limits and logs',[
   grid([field('Account switch threshold (%)',quota),field('Idle sleep duration',idle),field('Connections to Mozilla',upstream),
    field('Maximum client connections',max),field('Log connection destinations',verbose)]),
   actions([save('Save connection limits',function(latest){
    latest.accounts.switch_threshold_percent=Number(quota.value);
    latest.proxy.idle_sleep=idle.value.trim();
    latest.proxy.upstream_connections=Number(upstream.value);
    latest.proxy.max_connections=Number(max.value);
    latest.logging.verbose=verbose.checked;
   })])
  ]));
 }
});
