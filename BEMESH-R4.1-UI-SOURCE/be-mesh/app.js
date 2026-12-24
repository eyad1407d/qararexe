(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const state = {
    lang: 'ar', page: 'overview', navGroup: 'overview', theme: 'aurora', token: null, user: null,
    status: null, apps: {control:{}}, filesPath: '/etc/config', filesEntries: [], fileContent: null, fileReadPath: null,
    busy: false, restore: null, lastPing: '', backupDiff: '', fileSearchResults: []
  };

  const pages = ['overview','wireless','internet','devices','network','bridge','dhcp','routing','qos','security','services','users','system','diagnostics','backup','files','usb','advanced'];
  const READ_COMMANDS = new Set(['/usr/libexec/ero1-traffic-admin','/usr/libexec/ero1-support-bundle','/usr/libexec/ero1-control-read','/usr/libexec/ero1-backup-read','/usr/libexec/ero1-files-read','/usr/libexec/ero1-usb-storage-read','/usr/libexec/ero1-dhcp-admin','/usr/libexec/ero1-firewall-admin','/usr/libexec/ero1-route-admin']);
  const WRITE_COMMANDS = new Set(['/usr/libexec/ero1-traffic-admin','/usr/libexec/ero1-support-bundle','/usr/libexec/ero1-control-admin','/usr/libexec/ero1-wifi-admin','/usr/libexec/ero1-backup-admin','/usr/libexec/ero1-runtime-admin','/usr/libexec/ero1-dhcp-admin','/usr/libexec/ero1-wifi-schedule-admin','/usr/libexec/ero1-firewall-admin','/usr/libexec/ero1-route-admin']);
  const dict = {
    ar: {
      tagline:'مركز التحكم الموحد', mainMenu:'القائمة الرئيسية', theme:'المظهر', navOverview:'نظرة عامة', navConnectivity:'Wi-Fi والإنترنت', navLocalNetwork:'الشبكة المحلية', navPolicy:'التوجيه والحماية', navAdministration:'الإدارة', navTools:'الأدوات', overview:'الرئيسية', wireless:'Wi-Fi والنطاقان', internet:'مصادر الإنترنت', devices:'الأجهزة المتصلة', network:'الشبكة والمبدّل', bridge:'الجسور و VLAN', dhcp:'DHCP و DNS', routing:'التوجيه والمسارات', qos:'جودة الخدمة والنطاق', security:'الحماية والجدار', services:'الخدمات والمهام', users:'المستخدمون والصلاحيات', system:'النظام والمراقبة', diagnostics:'التشخيص والإصلاح', backup:'النسخ والاستعادة', files:'مدير الملفات', usb:'USB والتخزين', advanced:'الإعدادات المتقدمة',
      routerReady:'حالة الراوتر', ramOnly:'جلسة RAM مؤقتة', live:'قراءة مباشرة', refresh:'تحديث', adminLogin:'دخول الإدارة', footer:'تغييرات هذه النسخة مؤقتة في RAM فقط.',
      loginTitle:'تسجيل دخول المدير', loginText:'الحساب الثابت root. أدخل كلمة المرور فقط لفتح جميع أقسام الإدارة.', username:'اسم المستخدم', password:'كلمة المرور', login:'تسجيل الدخول', loginHint:'تنبيه: HTTP لا يشفّر كلمة المرور. استخدم كابل الإدارة أو شبكة موثوقة فقط، ولا تسجّل الدخول عبر Wi-Fi مفتوحة. غيّر كلمة مرور root فورًا.',
      title:{overview:'نظرة عامة',wireless:'إدارة شبكتي Wi-Fi',internet:'إدارة مصادر الإنترنت',devices:'الأجهزة والعملاء',network:'الشبكة والمبدّل',security:'الحماية والجدار الناري',system:'النظام والمراقبة',diagnostics:'التشخيص والإصلاح',backup:'النسخ الاحتياطي والاستعادة',files:'مدير الملفات',usb:'USB والتخزين',bridge:'الجسور و VLAN',dhcp:'إعدادات DHCP و DNS',routing:'التوجيه والمسارات',qos:'جودة الخدمة وإدارة النطاق',security:'الحماية والجدار الناري',services:'الخدمات والمهام',users:'المستخدمون والصلاحيات',system:'النظام والمراقبة',diagnostics:'التشخيص والإصلاح',backup:'النسخ الاحتياطي والاستعادة',files:'مدير الملفات',usb:'USB والتخزين',advanced:'الإعدادات المتقدمة'},
      desc:{overview:'شاشة واحدة للحالة العامة؛ بقية الأقسام مخصصة للتهيئة والإدارة التفصيلية.',wireless:'إدارة راديوي 2.4 و5GHz واختيار شبكتين منفصلتين أو شبكة واحدة مشتركة.',internet:'مصدر Ethernet الحالي، مشاركة الإنترنت، وخيارات WAN التي تحتاج تحققاً إضافياً.',devices:'العملاء وعقود DHCP ومعلومات الأجهزة المتصلة.',network:'واجهات الشبكة، المنافذ وخصائص Ethernet دون المساس بمسار الإدارة.',bridge:'إدارة جسر Be Mesh الداخلي وعضوية الراديوين وفصل VLAN. eth0 يبقى خارج جسر Wi-Fi.',dhcp:'تحكم مستقل في DHCP لكل شبكة لاسلكية، ونطاق العناوين ومدة العقد وخوادم DNS والأسماء المحلية.',routing:'جدول التوجيه والبوابات والسياسات؛ تعديل المسارات محجوب حتى اختبار الاسترجاع.',qos:'أجهزة IFB والإحصاءات وخيارات تشكيل المرور؛ التطبيق الفعلي ينتظر قياس دعم tc.',security:'جدار الحماية والسياسات وقواعد السماح والمنع والخدمات المكشوفة.',services:'خدمات النظام وعمليات الإقلاع والجدولة والخدمات المساندة.',users:'جلسات المدير وواجهات الدخول وACL؛ تغيير الصلاحيات الحساسة محجوب حتى تحقق إضافي.',system:'معلومات المعالج والذاكرة والساعة والسجلات ومراقبة الموارد.',diagnostics:'الفحوص وسجلات الإقلاع وإصلاح مساحة التشغيل المؤقتة.',backup:'إنشاء نسخ RAM والاستعادة بعد تأكيد صريح.',files:'استعراض آمن للملفات المسموح بها دون تحرير أو حذف.',usb:'حالة USB والتخزين؛ لا تظهر عمليات الكتابة أو التهيئة دون دعم مثبت.',advanced:'مصفوفة واجهات الإدارة وUCI وUBUS وسجل الأحداث والتكامل.'},
      loading:'جارٍ جلب الحالة…', noData:'لا توجد بيانات متاحة حالياً.', notLogged:'سجّل دخول المدير لعرض تفاصيل أدوات الإدارة وتنفيذ الأوامر المسموحة.',
      router:'الراوتر', clients:'العملاء', memory:'الذاكرة', uptime:'مدة التشغيل', ethernet:'مصدر الإنترنت السلكي', gateway:'البوابة', ip:'العنوان', status:'الحالة', active:'يعمل', inactive:'متوقف', unknown:'غير معروف', band5:'شبكة 5 جيجاهرتز', band24:'شبكة 2.4 جيجاهرتز', ssid:'اسم الشبكة', channel:'القناة / عرض النطاق', securityMode:'الحماية', open:'مفتوحة دون كلمة مرور', bss:'حالة البث', apsta:'وضع APSTA', isup:'الراديو', updateSsid:'تطبيق الاسم مؤقتاً', splitMode:'شبكتان منفصلتان', unifiedMode:'دمج النطاقين في شبكة واحدة', modeSplit:'إلغاء الدمج والعودة إلى شبكتين', modeUnified:'تفعيل شبكة موحّدة', unifiedHint:'عند التفعيل سيبث wl0 وwl1 الاسم نفسه داخل جسر br-mesh وشبكة DHCP واحدة 192.168.70.0/24. لن تبقى أسماء الشبكتين المنفصلتين ظاهرة. هذا دمج لشبكة LAN لاسلكية واحدة وليس جمعاً لسرعتي الإنترنت.', isolateWarning:'ملاحظة تعريف Broadcom: قراءة ap_isolate قد تبقى 1 رغم طلب 0. سيظل AP يعمل، لكن سلوك اتصال العملاء ببعضهم يحتاج اختباراً؛ لن ندّعي أنه غير معزول قبل التحقق.', ssidHint:'في الوضع المنفصل لكل نطاق اسم مستقل. عند الدمج يصبح الاسمان اسماً واحداً وشبكة IP واحدة.', unifiedSSID:'وضع شبكة Wi-Fi', applyBoth:'تطبيق الاسم على النطاقين', ssidReconnect:'قد تنقطع جلسة Wi-Fi الحالية للحظات؛ أعد الاتصال بالاسم الجديد بعد التطبيق.',
      passwordControl:'تغيير كلمة مرور Wi-Fi', passwordUnsupported:'مغلق حالياً: تعريف Broadcom wlctl على هذه اللوحة أعاد Unsupported عند set_pmk. لن نعرض زر حفظ يوهمك بأن الحماية نجحت. يبقى الإعداد الأول مفتوحاً، ولا تُخزّن أي كلمة مرور.',
      openNote:'الإعداد الأول مفتوح دون كلمة مرور أو MAC filtering. قراءة ap_isolate تُعرض كما يقرأها التعريف؛ استخدم Ethernet موثوقاً للإدارة حتى يكتمل اختبار سلوك العملاء.',
      internetReady:'مصدر الإنترنت الحالي', nat:'مشاركة الإنترنت / NAT', natText:'تجهيز DHCP/DNS وNAT للشبكتين عبر eth0 حسب المسار وDNS المتاحين عند الإقلاع.', wifiWan:'مصدر Wi-Fi WAN', wifiWanBlocked:'غير مفعل: اختبار APSTA على هذا التعريف لم يثبت بعد استقبال الإنترنت مع استمرار بث نقطة الوصول.', multiWan:'توزيع الحمل بين Ethernet وWi-Fi', multiWanBlocked:'غير مفعل: لا توجد واجهة WAN لاسلكية موثقة أو مراقبة failover كاملة على هذا الإصدار.', bonding:'دمج السرعة لاتصال واحد', bondingBlocked:'لا يمكن جمع سرعتي خطين لاتصال TCP واحد من الراوتر وحده. يحتاج ذلك طرف تجميع خارجي أو نفق multipath متوافق؛ kernel الحالي 4.1.51.',
      noLeases:'لا توجد عقود DHCP في ملف الإيجارات حالياً.', hostname:'اسم الجهاز', mac:'MAC', remaining:'المتبقي', expires:'انتهاء العقد', networkFact:'معلومة', actionBlocked:'هذا الإجراء محجوب من الخلفية الأصلية حتى لا تتغير خريطة المنافذ أو ينقطع اتصال الإدارة.', firewallBlocked:'إعادة تحميل الجدار الناري محجوبة حتى التحقق من وحدات kernel وقواعد WAN/LAN.',
      repairRuntime:'إصلاح مجلدات Runtime', repairHint:'ينشئ /var/run/ubus و/var/lock فقط عند غيابهما؛ لا يعيد تشغيل الخدمات.', run:'تنفيذ',
      backupCreate:'إنشاء نسخة احتياطية', backupHint:'تُحفظ النسخة مؤقتاً في RAM داخل /tmp/ero1-backups. نزّلها أو انسخها قبل إعادة التشغيل.', backupList:'النسخ المتوفرة', planRestore:'فحص الاستعادة', applyRestore:'تأكيد الاستعادة', restoreChallenge:'رمز التأكيد', restoreHint:'الاستعادة تكتب إلى /etc/config في RAM الحالية فقط، وتنشئ نسخة رجوع قبلها. لن تمسح معايرة أو NVRAM.', selectBackup:'اختر نسخة',
      path:'المسار', browse:'عرض المجلد', readFile:'قراءة الملف', fileContents:'محتوى الملف', filesReadOnly:'قراءة فقط: /etc/config و/tmp و/var/log و/mnt. الملفات الحساسة مخفية، والملفات الأكبر من 256KiB لا تُعرض.',
      usbDisabled:'غير متاح في kernel الحالي: CONFIG_USB / USB Host غير موجود. عمليات تهيئة وكتابة الأقسام لا تظهر.', luciLink:'فتح LuCI القديمة', consolidated:'الأقسام التي كانت موزعة على LuCI جُمعت هنا بتصميم Be Mesh. لا تزال بعض العمليات محجوبة لغياب إثبات الدعم المادي.',
      error:'خطأ', success:'تم', loggedIn:'تم تسجيل الدخول', loginFail:'فشل تسجيل الدخول؛ تحقق من كلمة المرور.', logout:'خروج', cancel:'إلغاء', refreshOk:'تم تحديث الحالة.', needLogin:'يلزم تسجيل دخول المدير أولاً.',
      bytes:'بايت', enabled:'مفعّل', disabled:'معطّل', readOnly:'قراءة فقط', blocked:'محجوب', unsupported:'غير مدعوم', noRecords:'لا توجد سجلات.', chooseFile:'اختر ملفاً للقراءة.', close:'إغلاق',
      pages:['عام','لاسلكي','إنترنت','أجهزة','شبكة','جسر','DHCP/DNS','توجيه','QoS','حماية','خدمات','مستخدمون','نظام','تشخيص','نسخ','ملفات','USB','متقدم']
    },
    en: {
      tagline:'Unified control center', mainMenu:'MAIN MENU', theme:'Theme', navOverview:'OVERVIEW', navConnectivity:'WI-FI & INTERNET', navLocalNetwork:'LOCAL NETWORK', navPolicy:'ROUTING & SECURITY', navAdministration:'ADMIN', navTools:'TOOLS', overview:'Overview', wireless:'Wi-Fi bands', internet:'Internet sources', devices:'Connected devices', network:'Network & switch', bridge:'Bridges & VLAN', dhcp:'DHCP & DNS', routing:'Routing & routes', qos:'QoS & bandwidth', security:'Security & firewall', services:'Services & tasks', users:'Users & permissions', system:'System & monitor', diagnostics:'Diagnostics & repair', backup:'Backup & restore', files:'File manager', usb:'USB & storage', advanced:'Advanced settings',
      routerReady:'Router status', ramOnly:'Temporary RAM session', live:'Live status', refresh:'Refresh', adminLogin:'Admin login', footer:'All changes in this build are RAM-only.',
      loginTitle:'Administrator sign in', loginText:'The administrator account is fixed as root. Enter only the password to unlock the dashboard.', username:'Username', password:'Password', login:'Sign in', loginHint:'Warning: HTTP does not encrypt your password. Use a trusted wired management connection only; never sign in over open Wi-Fi. Change the default root password immediately.',
      title:{overview:'Overview',wireless:'Wi-Fi radio management',internet:'Internet sources and WAN',devices:'Devices and clients',network:'Network and switch',bridge:'Bridge and VLAN configuration',dhcp:'DHCP and DNS settings',routing:'Routing and route policies',qos:'Quality of service and bandwidth',security:'Security and firewall',services:'System services and scheduled tasks',users:'Users and access control',system:'System monitor',diagnostics:'Diagnostics and repair',backup:'Backup and restore',files:'File manager',usb:'USB and storage',advanced:'Advanced control plane'},
      desc:{overview:'A single status screen. The remaining sections are dedicated to configuration and administration.',wireless:'Manage both 2.4 and 5 GHz radios and choose separate SSIDs or one shared network.',internet:'Current Ethernet uplink, Internet sharing, and WAN features requiring further validation.',devices:'Clients, DHCP leases and connected-device details.',network:'Network interfaces, ports and Ethernet properties without altering the management path.',bridge:'Manage the internal Be Mesh bridge and radio membership. eth0 remains outside the Wi-Fi bridge.',dhcp:'Per-network DHCP switches, address pools, lease duration, upstream DNS and local host names.',routing:'Route tables, gateways and policy routing; route writes are blocked until rollback is tested.',qos:'IFB devices, statistics and traffic shaping; actual apply waits for tc capability validation.',security:'Firewall zones, allow/deny policy, rules and exposed services.',services:'System daemons, startup order, schedules and support services.',users:'Administrator sessions, login interfaces and ACLs; sensitive permission changes remain blocked pending validation.',system:'CPU, memory, clock, logs and resource monitoring.',diagnostics:'System checks, boot logs and temporary runtime repair.',backup:'RAM backup and /etc/config restore after explicit confirmation.',files:'Safe browsing of permitted files; no upload, edit or delete.',usb:'USB and storage status; destructive actions remain hidden until support is proven.',advanced:'Administration API, UCI/UBUS capabilities, event history and integrations.'},
      loading:'Loading status…', noData:'No data available.', notLogged:'Sign in to inspect management tools and run permitted actions.', router:'Router', clients:'Clients', memory:'Memory', uptime:'Uptime', ethernet:'مصدر الإنترنت السلكي', gateway:'Gateway', ip:'Address', status:'Status', active:'Active', inactive:'Inactive', unknown:'Unknown', band5:'شبكة 5 جيجاهرتز', band24:'شبكة 2.4 جيجاهرتز', ssid:'Network name', channel:'Channel / width', securityMode:'Security', open:'Open — no password', bss:'BSS state', apsta:'APSTA mode', isup:'Radio', updateSsid:'Apply name temporarily', splitMode:'Two separate networks', unifiedMode:'Combine both bands into one network', modeSplit:'Disable unified mode', modeUnified:'Enable one unified network', unifiedHint:'When enabled, wl0 and wl1 use one SSID on the br-mesh bridge with one DHCP subnet (192.168.70.0/24). The two old SSID names stop broadcasting. This creates one wireless LAN, not Internet speed bonding.', isolateWarning:'Broadcom driver note: ap_isolate may still read back as 1 after requesting 0. The AP will remain active, but peer-to-peer client behavior needs testing; the UI will not claim isolation is disabled until verified.', ssidHint:'In split mode each band has its own name. Unified mode uses one SSID and one IP network across both radios.', unifiedSSID:'Wi-Fi network mode', applyBoth:'Apply one name to both radios', ssidReconnect:'The current Wi-Fi session may drop briefly; reconnect using the new name after applying.',
      passwordControl:'Change Wi-Fi password', passwordUnsupported:'Disabled: the Broadcom wlctl driver returned Unsupported for set_pmk on this board. We will not show a save button that implies security was applied. Initial setup remains open; no password is stored.',
      openNote:'Initial setup is open without a password or MAC filtering. The ap_isolate value is reported as returned by the driver; use trusted Ethernet for administration until client-peer behavior is tested.',
      internetReady:'Current Internet source', nat:'Internet sharing / NAT', natText:'DHCP/DNS and NAT for both Wi-Fi networks through eth0 when a default route and resolver are available at boot.', wifiWan:'Wi-Fi WAN source', wifiWanBlocked:'Disabled: APSTA has not been validated on this driver for upstream Wi-Fi while keeping the local AP active.', multiWan:'Ethernet + Wi-Fi load balancing', multiWanBlocked:'Disabled: no validated wireless WAN interface or full failover health checks in this build.', bonding:'Single-connection speed bonding', bondingBlocked:'A router alone cannot combine two links into one TCP flow. This needs a remote aggregation endpoint or compatible multipath tunnel; current kernel is 4.1.51.',
      noLeases:'No DHCP leases currently available.', hostname:'Hostname', mac:'MAC', remaining:'Remaining', expires:'Expires', networkFact:'Fact', actionBlocked:'This action is blocked in the original backend until port mapping is verified, to avoid losing management access.', firewallBlocked:'Firewall reload is blocked until kernel modules and WAN/LAN rules are validated.',
      repairRuntime:'Repair runtime directories', repairHint:'Creates /var/run/ubus and /var/lock only if missing; does not restart services.', run:'Run',
      backupCreate:'Create backup', backupHint:'Saved temporarily in RAM at /tmp/ero1-backups. Download/copy it before reboot.', backupList:'Available backups', planRestore:'Validate restore', applyRestore:'Confirm restore', restoreChallenge:'Confirmation code', restoreHint:'Restore writes /etc/config into current RAM only and creates a rollback archive first. It does not touch calibration or NVRAM.', selectBackup:'Choose backup',
      path:'Path', browse:'Browse folder', readFile:'Read file', fileContents:'File contents', filesReadOnly:'Read-only: /etc/config, /tmp, /var/log and /mnt. Sensitive files are hidden; files larger than 256KiB are not shown.',
      usbDisabled:'Unavailable in this kernel: CONFIG_USB / USB Host is absent. Partition formatting/writes are not exposed.', luciLink:'Open legacy LuCI', consolidated:'Areas formerly spread across LuCI are consolidated here in the Be Mesh design. Some operations remain blocked because hardware support is not verified.',
      error:'Error', success:'Done', loggedIn:'Signed in', loginFail:'Sign in failed; check the password.', logout:'Sign out', cancel:'Cancel', refreshOk:'Status refreshed.', needLogin:'Please sign in as administrator first.',
      bytes:'bytes', enabled:'Enabled', disabled:'Disabled', readOnly:'Read only', blocked:'Blocked', unsupported:'Unsupported', noRecords:'No records.', chooseFile:'Choose a file to read.', close:'Close', pages:['Overview','Wi-Fi','Internet','Devices','Network','Bridge','DHCP/DNS','Routing','QoS','Security','Services','Users','System','Diagnostics','Backup','Files','USB','Advanced']
    }
  };
  const t = (key) => dict[state.lang][key] ?? key;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = (n) => Number.isFinite(Number(n)) ? Number(n).toLocaleString(state.lang === 'ar' ? 'ar' : 'en') : '—';
  const fact = (label,value,status='info') => `<div class="fact"><span>${esc(label)}</span><b>${esc(value)}</b><small class="badge ${status==='blocked'||status==='warn'?'warn':status==='error'?'bad':''}">${esc(status)}</small></div>`;
  const heading = (page) => `<div class="page-heading"><div><p class="eyebrow">BE MESH · ERO1</p><h1>${esc(t('title')[page])}</h1><p>${esc(t('desc')[page])}</p></div><span class="page-index">${pages.indexOf(page)+1} / 18</span></div>`;
  const panel = (title, body, cls='col-12') => `<section class="panel ${cls}"><div class="panel-head"><h2>${esc(title)}</h2></div>${body}</section>`;

  function toast(message, bad=false) {
    const el = $('#toast'); if (!el) return;
    el.textContent = message; el.style.borderColor = bad ? 'rgba(240,143,131,.55)' : 'rgba(99,211,196,.4)';
    el.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 3400);
  }
  function setBusy(on) { state.busy = on; const b=$('#refresh'); if(b){b.classList.toggle('busy',on);b.disabled=on;} }

  async function apiRequest(action, payload={}) {
    if (!state.token) throw new Error(t('needLogin'));
    const response=await fetch('/cgi-bin/be-mesh-api',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token:state.token,...payload})});
    let data={}; try { data=await response.json(); } catch(_) { throw new Error('Invalid API response'); }
    if(response.status===401){lockSession();throw new Error(t('needLogin'));}
    if(!response.ok||data.ok===false) throw new Error(data.message||`API HTTP ${response.status}`);
    return data;
  }
  function lockSession() {
    state.token=null; state.user=null; state.status=null; state.apps={control:{}};
    const shell=$('#app-shell'); if(shell)shell.hidden=true;
    const modal=$('#login-modal'); if(modal)modal.hidden=false;
    const pw=$('#login-password'); if(pw)pw.value='';
  }
  async function login(password) {
    const response=await fetch('/cgi-bin/be-mesh-auth',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'login',password})});
    let data;
    try { data=await response.json(); }
    catch(_) { throw new Error(state.lang==='ar'?'ردّ خادم تسجيل الدخول ليس JSON صالحًا.':'The login server returned invalid JSON.'); }
    if(!response.ok||!data.ok||!data.token) throw new Error(data.message||'AUTH_FAILED');
    state.token=data.token; state.user='root';
    $('#login-password').value=''; $('#login-modal').hidden=true; $('#app-shell').hidden=false;
    $('#login-open').innerHTML=`<span>${state.lang==='ar'?'خروج':'Sign out'}</span>`;
    toast(t('loggedIn')); toast(state.lang==='ar'?'تنبيه: كلمة المرور الافتراضية ضعيفة. غيّرها من المستخدمون والصلاحيات.':'Warning: default password is weak. Change it in Users & Permissions.',true);
    await refreshData();
  }
  async function logout() {
    try { await apiRequest('logout'); } catch(_) {}
    lockSession(); $('#login-open').innerHTML=`♙ <span>${t('adminLogin')}</span>`; toast(t('logout'));
  }
  async function fileExec(path, params=[], write=false) {
    if (write ? !WRITE_COMMANDS.has(path) : !READ_COMMANDS.has(path)) throw new Error('RPC command path is not allow-listed for this access mode');
    const r=await apiRequest('exec',{command:path,params,write:!!write});
    if (Number(r.code)!==0) throw new Error((r.stderr||r.stdout||`command exit ${r.code}`).trim());
    const out=String(r.stdout||'').trim(); if (!out) return {};
    try { const parsed=JSON.parse(out); if(parsed.ok===false) throw new Error(parsed.message||'Backend rejected request'); return parsed; }
    catch(e) { if(e instanceof SyntaxError) throw new Error(out.slice(0,500)); throw e; }
  }
  async function loadApp(app, path, args=['status']) {
    try { state.apps[app]=await fileExec(path,args); } catch(e) { state.apps[app]={ok:false,message:e.message,facts:[],details:''}; }
  }
  async function loadControl(page) {
    try { state.apps.control[page]=await fileExec('/usr/libexec/ero1-control-read',[page]); state.apps[page]=state.apps.control[page]; }
    catch(e) { state.apps.control[page]={ok:false,message:e.message,facts:[],details:''}; state.apps[page]=state.apps.control[page]; }
  }
  async function loadPageData(page) {
    if (!state.token) return;
    // Lazy, one-page-at-a-time reads avoid spawning every diagnostic helper on each refresh.
    switch(page) {
      case 'wireless': case 'devices': await loadControl('devices'); break;
      case 'internet': case 'network': case 'bridge': case 'dhcp': case 'routing': case 'qos': case 'security': case 'services': case 'users': case 'system': case 'diagnostics': case 'advanced': await loadControl(page); if(page==='dhcp') await loadApp('dhcpSettings','/usr/libexec/ero1-dhcp-admin',['status']); if(page==='routing') await loadApp('staticRoutes','/usr/libexec/ero1-route-admin',['status']); if(page==='security') await loadApp('portForward','/usr/libexec/ero1-firewall-admin',['status']); break;
      case 'backup': await loadApp('backup','/usr/libexec/ero1-backup-read'); break;
      case 'files': await loadApp('files','/usr/libexec/ero1-files-read',['status']); break;
      case 'usb': await loadApp('usb','/usr/libexec/ero1-usb-storage-read'); await loadControl('usb'); break;
    }
  }
  async function refreshData() {
    if (!state.token) { lockSession(); return; }
    setBusy(true);
    try { const r=await apiRequest('status'); state.status=r.status||null; await loadPageData(state.page); render(); }
    catch(e) { if(state.token) toast(`${t('error')}: ${e.message}`,true); }
    setBusy(false);
  }
  function factsHtml(data) {
    const facts=Array.isArray(data?.facts)?data.facts:[];
    return facts.length?`<div class="fact-list">${facts.map(f=>fact(f.label,f.value,f.state)).join('')}</div>`:`<div class="empty">${esc(data?.message||t('noData'))}</div>`;
  }
  function radioInfo(key) {
    return state.status?.wifi?.aps?.[key] || (key==='5g'?state.status?.wifi?.aps?.['5g']:state.status?.wifi?.aps?.['2g']) || {};
  }
  function radioCard(key,iface,title) {
    const r=radioInfo(key); const band=key==='5g'?'5g':'2g';
    const active=(r.bss==='up'&&String(r.isup)==='1')||r.active===true;
    return `<article class="radio-card"><div class="radio-card-head"><div><div class="eyebrow">${esc(title)}</div><h3>${key==='5g'?'5 GHz':'2.4 GHz'}</h3></div><span class="badge ${active?'':'warn'}">${active?t('active'):t('inactive')}</span><span class="band-token">${key==='5g'?'5G':'2G'}</span></div><div class="radio-card-body"><div class="ssid-line"><span>${t('ssid')}</span><b>${esc(r.ssid||'—')}</b></div><div class="radio-meta"><div><small>${t('channel')}</small><b>${esc(r.channel||'—')}</b></div><div><small>${t('securityMode')}</small><b>${esc(r.security||t('open'))}</b></div><div><small>${t('bss')}</small><b>${esc(r.bss||'—')}</b></div></div></div></article>`;
  }
  function renderOverview() {
    const s=state.status||{}, eth=s.ethernet||{},sys=s.system||{}, guest=s.guest||{};
    const clients=Array.isArray(guest.clients)?guest.clients.length:Number(guest.lease_count||0);
    const aps=s.wifi?.aps||{};
    const active=[aps['5g'],aps['2g']].filter(r=>r&&r.bss==='up'&&String(r.isup)==='1').length;
    const traffic=s.traffic||{}, health=s.health||{};
    const fmtBytes=v=>{let n=Number(v)||0;const u=['B','KB','MB','GB'];let i=0;while(n>=1024&&i<u.length-1){n/=1024;i++;}return `${n.toFixed(i?1:0)} ${u[i]}`;};
    const topology=`<div class="topology"><div class="topology-node"><strong>${state.lang==='ar'?'الإنترنت والبوابة':'Internet gateway'}</strong><small>${esc(eth.gateway||'—')} · ${esc(eth.state||'unknown')}</small></div><div class="topology-node"><strong>${state.lang==='ar'?'الاتصال السلكي':'Wired connection'}</strong><small>${esc(eth.address||'—')}</small></div><div class="topology-node"><strong>${state.lang==='ar'?'شبكة 5 جيجاهرتز':'5 GHz network'}</strong><small>${esc(guest.networks?.['5g']||'192.168.60.1/24')}</small></div><div class="topology-node"><strong>${state.lang==='ar'?'شبكة 2.4 جيجاهرتز':'2.4 GHz network'}</strong><small>${esc(guest.networks?.['2g']||'192.168.50.1/24')}</small></div></div>`;
    const healthLabel=(v)=>v==='PASS'?(state.lang==='ar'?'سليم':'OK'):v==='FAIL'?(state.lang==='ar'?'فشل':'Failed'):(state.lang==='ar'?'غير معروف':'Unknown');
    const healthCard=`<section class="panel col-12 health-panel"><div class="panel-head"><h2>${state.lang==='ar'?'صحة الشبكة':'Network health'}</h2><span class="badge">${esc(health.last_sample||'—')}</span></div><div class="health-grid">${[['Gateway',health.gateway],['Internet',health.external_ip],['DNS',health.dns],['NAT',guest.nat_state==='ready'?'PASS':'FAIL']].map(([k,v])=>`<div class="health-item"><small>${esc(k)}</small><b class="${v==='PASS'?'ok':v==='FAIL'?'bad':'warn'}">${healthLabel(v)}</b></div>`).join('')}</div><p class="muted">${state.lang==='ar'?'يُحدّث الفحص كل 60 ثانية؛ الحالة لا تغيّر المسارات أو إعدادات الاتصال.':'Health probes run every 60 seconds and do not change routes or uplink settings.'}</p><button class="btn primary" data-action="health-check">${state.lang==='ar'?'فحص شامل الآن':'Run full check now'}</button></section>`;
    const trafficNames=[['eth0',state.lang==='ar'?'الإنترنت السلكي':'Wired Internet'],['wl0',state.lang==='ar'?'شبكة 5 جيجاهرتز':'5 GHz Wi-Fi'],['wl1',state.lang==='ar'?'شبكة 2.4 جيجاهرتز':'2.4 GHz Wi-Fi']]; const trafficHtml=`<div class="traffic-grid">${trafficNames.map(([n,label])=>`<div class="traffic-card"><b>${label}</b><small>RX ${fmtBytes(traffic[n]?.rx_bytes)} · TX ${fmtBytes(traffic[n]?.tx_bytes)}</small><small>${fmtBytes(traffic[n]?.rx_bps||0)}/s ↓ · ${fmtBytes(traffic[n]?.tx_bps||0)}/s ↑</small></div>`).join('')}</div><p class="muted">${state.lang==='ar'?'سرعات تقريبية من عينتين متتاليتين عند تحديث الحالة، مع عدادات تراكمية منذ الإقلاع؛ ليست اختبار سرعة خط مستقل.':'Approximate rates between consecutive status samples, plus cumulative counters since boot; this is not a standalone Internet speed test.'}</p><h3>${state.lang==='ar'?'أحدث أحداث الشبكة':'Recent network events'}</h3><ul class="event-list">${(s.events||[]).slice(-5).map(e=>`<li>${esc(e)}</li>`).join('')||`<li>${state.lang==='ar'?'لا توجد أحداث مسجلة بعد':'No events recorded yet'}</li>`}</ul>`;
    const ar=state.lang==='ar', L=(a,e)=>ar?a:e, up=Number(sys.uptime)||0;
    const upText=up?`${Math.floor(up/86400)}${L('ي','d')} ${Math.floor(up%86400/3600)}${L('س','h')} ${Math.floor(up%3600/60)}${L('د','m')}`:'—';
    const chips=[[L('البوابة','Gateway'),health.gateway],[L('الإنترنت','Internet'),health.external_ip],['DNS',health.dns],['NAT',guest.nat_state==='ready'?'PASS':guest.nat_state?'FAIL':'']].map(([k,v])=>`<span class="${v==='PASS'?'up':v==='FAIL'?'down':''}">${k}${v==='PASS'||v==='FAIL'?'':' ؟'}</span>`).join('');
    const band=`<section class="status-band"><div><h2>${eth.state==='up'?L('الاتصال السلكي يعمل','Wired link is up'):L('الاتصال السلكي غير مؤكد','Wired link not confirmed')}</h2><div class="chips">${chips}</div></div><button class="btn" data-action="health-check">${L('فحص صحة الشبكة','Run health check')}</button></section>`;
    const tiles=`<div class="tiles"><div><b>${num(clients)}</b><span>${t('clients')}</span></div><div><b>${num(active)}/2</b><span>Wi-Fi</span></div><div><b>${upText}</b><span>${t('uptime')}</span></div></div>`;
    return `${heading('overview')}${band}${tiles}<div class="radio-grid">${radioCard('5g','wl0',t('band5'))}${radioCard('2g','wl1',t('band24'))}</div><div class="grid">${panel(L('خريطة الشبكة','Network map'),topology,'col-12')}${panel(L('استهلاك الواجهات','Interface traffic'),trafficHtml,'col-12')}</div>`;
  }
  function parseWifiScanRows(raw) {
    const rows=[]; let current=null;
    const finish=()=>{if(current?.ssid) rows.push(current); current=null;};
    for(const line of String(raw||'').split(/\r?\n/)){
      const m=line.match(/^\s*(SSID|BSSID|Chanspec|RSSI|Flags):\s*(.*?)\s*$/i);
      if(!m) continue;
      const key=m[1].toLowerCase(), value=m[2];
      if(key==='ssid'){
        if(current?.ssid) finish();
        current={ssid:value.replace(/^['"]|['"]$/g,'').trim(),channel:'—',signal:'—',security:'غير محددة'};
      } else if(current && key==='chanspec'){
        const spec=value.match(/\(([^)]+)\)/); current.channel=spec?spec[1]:(value.match(/\b[0-9]{1,3}(?:\/[0-9]{2,3})?\b/)||[])[0]||'—';
      } else if(current && key==='rssi'){
        current.signal=(value.match(/-?\d+/)||[])[0]||'—';
      } else if(current && key==='flags'){
        current.security=/WPA3/i.test(value)?'WPA3':/WPA2|RSN/i.test(value)?'WPA2':/WPA/i.test(value)?'WPA':/WEP/i.test(value)?'WEP':'مفتوحة / غير معلنة';
      }
    }
    finish(); return rows;
  }
  function wifiUplinkPanel() {
    const ar=state.lang==='ar';
    const scan=state.apps.wifiScan||{};
    const scanText=scan.details||scan.message|| (ar?'لم يبدأ البحث بعد. اختر النطاق ثم اضغط بحث.':'No scan yet. Select a band and start a scan.');
    const scanRows=parseWifiScanRows(scan.details||'');
    const scanUi=scanRows.length?`<div class="scan-network-list">${scanRows.map(row=>`<article class="scan-network"><div><b>${esc(row.ssid)}</b><small>${ar?'القناة':'Channel'}: ${esc(row.channel)}</small></div><div><b>${row.signal==='—'?'—':`${esc(row.signal)} dBm`}</b><small>${ar?'قوة الإشارة':'Signal'}</small></div><span class="badge">${esc(row.security)}</span></article>`).join('')}</div>`:`<p class="muted">${esc(scan.message|| (ar?'لم يبدأ البحث بعد.':'No scan yet.'))}</p>`;
    return `<section class="panel uplink-panel compact-uplink">
      <div class="panel-head"><div><p class="eyebrow">WIRELESS UPLINK</p><h2>${ar?'شبكة خارجية لاستقبال الإنترنت':'External Wi-Fi Internet source'}</h2></div><span class="badge warn">${ar?'الاتصال لم يُعتمد بعد':'Connection not validated'}</span></div>
      <div class="scan-controls"><div class="field"><label for="wifi-scan-band">${ar?'النطاق المستخدم للبحث':'Band to scan'}</label><select id="wifi-scan-band"><option value="wl0">${ar?'5 جيجاهرتز':'5 GHz'}</option><option value="wl1">${ar?'2.4 جيجاهرتز':'2.4 GHz'}</option></select></div><div class="field scan-button-field"><label>${ar?'الشبكات القريبة':'Nearby networks'}</label><button class="btn primary" data-action="wifi-scan">${ar?'بحث عن شبكات Wi-Fi':'Scan for Wi-Fi networks'}</button></div><div class="field"><label>${ar?'حالة الاتصال':'Connection status'}</label><span class="scan-status">${ar?'الانضمام غير مفعّل حتى اختبار STA/APSTA':'Join remains disabled until STA/APSTA is validated'}</span></div></div>
      <div class="scan-results" aria-live="polite"><div class="scan-results-head"><b>${ar?'الشبكات التي عُثر عليها':'Networks found'}</b><span class="badge">${scanRows.length}</span></div>${scanUi}${scan.details?`<details class="diagnostic-details"><summary>${ar?'عرض تفاصيل تقنية إضافية':'Technical scan details'}</summary><pre class="code-view">${esc(scanText)}</pre></details>`:''}</div>
      <div class="uplink-join"><div class="field"><label for="wifi-uplink-ssid">${ar?'اسم الشبكة الخارجية':'External network name'}</label><input id="wifi-uplink-ssid" maxlength="32" placeholder="SSID" disabled></div><div class="field"><label for="wifi-uplink-password">${ar?'كلمة مرور الشبكة الخارجية':'External network password'}</label><input id="wifi-uplink-password" type="password" maxlength="63" placeholder="••••••••" disabled></div><div class="field join-action"><label>${ar?'الانضمام وإعادة البث':'Join and rebroadcast'}</label><button class="btn" disabled>${ar?'غير متاح بعد':'Not available yet'}</button></div></div>
      <p class="inline-note warn">${ar?'البحث هنا قراءة فقط ولا يغيّر وضع الراديو. قد يرفض تعريف Broadcom البحث أثناء البث؛ عندها سيعرض سبب الرفض دون تفعيل APSTA. ما زال اختبار اتصال STA مع استمرار نقطة الوصول غير ناجح، لذلك يبقى الانضمام والـRepeater معطّلين.':'Scanning is read-only and does not enable APSTA. The Broadcom driver may reject scans while the AP is active; the page reports the actual result. STA association with AP running is still unproven, so joining and repeater mode remain disabled.'}</p>
    </section>`;
  }

  function renderWireless() {
    const aps=state.status?.wifi?.aps||{};
    const mode=state.status?.wifi?.mode||'split';
    const unified=mode==='unified';
    const bandCard=(key,iface,title,ssidDefault,channelOptions)=>{
      const r=aps[key]||{};
      const active=(r.bss==='up'&&String(r.isup)==='1')||r.active===true;
      const ssid=r.ssid||ssidDefault;
      const sec=r.security||((String(r.wsec)==='0'||String(r.wpa_auth)==='0x0')?(state.lang==='ar'?'مفتوحة':'Open'):(state.lang==='ar'?'غير محددة':'Unknown'));
      const isolate=String(r.ap_isolate)==='1';
      return `<section class="panel band-settings-card">
        <div class="band-card-head"><div class="band-mark">${key==='5g'?'5G':'2.4G'}</div><div class="band-title"><h2>${esc(title)}</h2><small>${active?(state.lang==='ar'?'البث يعمل':'Broadcasting'):(state.lang==='ar'?'البث غير نشط':'Broadcast inactive')}</small></div><span class="badge ${active?'':'warn'}">${active?(state.lang==='ar'?'نشط':'Active'):(state.lang==='ar'?'متوقف':'Inactive')}</span></div>
        <div class="band-quick-facts"><div><small>${state.lang==='ar'?'الحماية':'Security'}</small><b>${esc(sec)}</b></div><div><small>${state.lang==='ar'?'القناة':'Channel'}</small><b>${esc(r.channel||'—')}</b></div><div><small>${state.lang==='ar'?'الاتصال':'Client access'}</small><b>${isolate?(state.lang==='ar'?'العزل غير مؤكد':'Isolation warning'):(state.lang==='ar'?'متاح':'Allowed')}</b></div></div>
        <div class="field band-ssid-field"><label for="ssid-${iface}">${state.lang==='ar'?'اسم الشبكة':'Network name'}</label><div class="inline-control"><input id="ssid-${iface}" maxlength="32" value="${esc(ssid)}" pattern="[A-Za-z0-9._-]{1,32}"><button class="btn primary" data-action="ssid" data-iface="${iface}">${state.lang==='ar'?'حفظ الاسم':'Save name'}</button></div></div>
        <div class="band-control-grid"><div class="field"><label for="channel-${iface}">${state.lang==='ar'?'القناة وعرض النطاق':'Channel and width'}</label><select id="channel-${iface}"><option value="">${state.lang==='ar'?'الإبقاء على الحالي':'Keep current'}</option>${channelOptions.map(v=>`<option value="${v}">${v.replace('/',' · ')}</option>`).join('')}</select></div><div class="field"><label>${state.lang==='ar'?'إعادة تشغيل النطاق':'Restart band'}</label><button class="btn" data-action="wifi-restart" data-iface="${iface}">${state.lang==='ar'?'إعادة تشغيل':'Restart'}</button></div></div>
        <div class="band-security-row"><div><b>${state.lang==='ar'?'كلمة مرور Wi-Fi':'Wi-Fi password'}</b><small>${state.lang==='ar'?'تغيير كلمة المرور يحتاج إثبات WPA2 من التعريف':'Password changes require verified WPA2 support'}</small></div><button class="btn" disabled>${state.lang==='ar'?'غير متاح حالياً':'Unavailable'}</button></div>
        <details class="band-schedule"><summary>${state.lang==='ar'?'جدولة تشغيل هذا النطاق':'Schedule this band'}</summary><div class="schedule-inline"><div class="field"><label for="schedule-on-${iface}">${state.lang==='ar'?'التشغيل':'Start'}</label><input id="schedule-on-${iface}" type="time" value="07:00"></div><div class="field"><label for="schedule-off-${iface}">${state.lang==='ar'?'الإيقاف':'Stop'}</label><input id="schedule-off-${iface}" type="time" value="23:00"></div><div class="field"><label for="schedule-days-${iface}">${state.lang==='ar'?'الأيام':'Days'}</label><input id="schedule-days-${iface}" value="*" maxlength="13"></div><button class="btn" data-action="wifi-schedule-save" data-iface="${iface}">${state.lang==='ar'?'حفظ الجدولة':'Save schedule'}</button><button class="btn" data-action="wifi-schedule-clear" data-iface="${iface}">${state.lang==='ar'?'إلغاء':'Clear'}</button></div></details>
        ${isolate?`<p class="inline-note warn compact-note">${state.lang==='ar'?'عزل الأجهزة على هذا النطاق لم يُحسم بعد.':'Client isolation on this band is not yet confirmed.'}</p>`:''}
      </section>`;
    };
    const modePanel=`<section class="panel mode-panel"><div class="panel-head"><div><p class="eyebrow">NETWORK MODE</p><h2>${state.lang==='ar'?'طريقة بث الشبكتين':'Wi-Fi network mode'}</h2></div><span class="badge">${unified?(state.lang==='ar'?'شبكة موحدة':'Unified'):(state.lang==='ar'?'شبكتان منفصلتان':'Separate networks')}</span></div><div class="mode-select compact-mode"><button class="mode-choice ${!unified?'selected':''}" data-action="wifi-mode" data-mode="split"><strong>${state.lang==='ar'?'منفصلتان':'Separate'}</strong><small>${state.lang==='ar'?'اسم وعنوان مستقل لكل نطاق':'Separate name and IP range per band'}</small></button><button class="mode-choice ${unified?'selected':''}" data-action="wifi-mode" data-mode="unified"><strong>${state.lang==='ar'?'موحدة':'Unified'}</strong><small>${state.lang==='ar'?'اسم واحد وعنوان IP واحد للنطاقين':'One name and one IP network for both bands'}</small></button></div>${!unified?`<div class="field mode-name-field"><label for="ssid-both">${state.lang==='ar'?'اسم الشبكة عند الدمج':'Name for unified mode'}</label><div class="inline-control"><input id="ssid-both" maxlength="32" value="${esc(aps['5g']?.ssid||'BeMesh-XKQF')}"><span class="muted">${state.lang==='ar'?'يُستخدم فقط عند اختيار وضع موحّد':'Used only when switching to unified mode'}</span></div></div>`:`<div class="field mode-name-field"><label for="ssid-both">${state.lang==='ar'?'اسم الشبكة الموحدة':'Unified network name'}</label><div class="inline-control"><input id="ssid-both" maxlength="32" value="${esc(aps['5g']?.ssid||'BeMesh-XKQF')}"><button class="btn primary" data-action="ssid-both">${state.lang==='ar'?'حفظ الاسم':'Save name'}</button></div></div>`}</section>`;
    const bandCards=unified
      ? `<section class="panel unified-radio-summary"><div class="panel-head"><h2>${state.lang==='ar'?'حالة النطاقين في الشبكة الموحدة':'Two bands in the unified network'}</h2><span class="badge">${esc(aps['5g']?.ssid||aps['2g']?.ssid||'—')}</span></div><div class="radio-grid">${[['5g','5 GHz'],['2g','2.4 GHz']].map(([key,title])=>{const r=aps[key]||{};const active=r.bss==='up'&&String(r.isup)==='1';return `<div class="band-quick-facts"><div><small>${title}</small><b>${active?(state.lang==='ar'?'يعمل':'Active'):(state.lang==='ar'?'متوقف':'Inactive')}</b></div><div><small>${state.lang==='ar'?'القناة':'Channel'}</small><b>${esc(r.channel||'—')}</b></div><div><small>${state.lang==='ar'?'الحماية':'Security'}</small><b>${esc(r.security||(state.lang==='ar'?'مفتوحة':'Open'))}</b></div></div>`;}).join('')}</div></section>`
      : `<div class="band-settings-grid">${bandCard('5g','wl0',state.lang==='ar'?'شبكة 5 جيجاهرتز':'5 GHz network','BeMesh-XKQF-5GHz',['36/20','36/40','36/80','40/20','44/20','48/20'])}${bandCard('2g','wl1',state.lang==='ar'?'شبكة 2.4 جيجاهرتز':'2.4 GHz network','BeMesh-XKQF-2.4GHz',['2g1/20','2g6/20','2g11/20'])}</div>`;
    return `${heading('wireless')}<div class="wifi-layout">${modePanel}${wifiUplinkPanel()}</div>${bandCards}<section class="panel peer-compact"><div class="panel-head"><h2>${state.lang==='ar'?'السماح باتصال الأجهزة ببعضها':'Client-to-client connectivity'}</h2><span class="badge warn">${state.lang==='ar'?'بحاجة إلى اختبار':'Needs testing'}</span></div><p class="muted">${state.lang==='ar'?'لن نؤكد السماح بالاتصال بين الأجهزة حتى ينجح اختبار جهازين فعلياً.':'Peer access is not reported as working until two real clients pass a connectivity test.'}</p><button class="btn" data-action="peer-open">${state.lang==='ar'?'إعادة فحص هذه الخاصية':'Retry validation'}</button></section>`;
  }

  function renderInternet() {
    const eth=state.status?.ethernet||{};
    const nat=state.status?.system?.ip_forward; const natState=state.status?.guest?.nat_state||'unknown'; const mode=state.status?.guest?.mode||'split'; const nets=state.status?.guest?.networks||{};
    const live=state.apps.control?.internet||{};
    return `${heading('internet')}<div class="grid"><section class="panel col-6"><div class="panel-head"><h2>${t('internetReady')}</h2><span class="badge">${state.lang==='ar'?'سلكي':'Wired'}</span></div>${factsHtml({facts:[{label:t('status'),value:eth.state||t('unknown'),state:eth.state==='up'?'ok':'warn'},{label:t('ip'),value:eth.address||'—'},{label:t('gateway'),value:eth.gateway||'—'},{label:'IPv4 forwarding',value:String(nat)==='1'?t('enabled'):t('disabled')} ]})}<p class="muted">${esc(t('natText'))}</p></section><section class="panel col-6"><div class="panel-head"><h2>${t('nat')}</h2><span class="badge ${natState==='ready'?'':'warn'}">${natState==='ready'?(state.lang==='ar'?'NAT جاهز':'NAT ready'):(state.lang==='ar'?'NAT غير مؤكد':'NAT not confirmed')}</span></div><p class="muted">${esc(t('natText'))}</p><div class="pill-list">${mode==='unified'?`<span class="pill">${state.lang==='ar'?'الشبكة الموحدة':'Unified network'} · 192.168.70.1/24</span>`:`<span class="pill">${state.lang==='ar'?'شبكة 5 جيجاهرتز':'5 GHz network'} · ${esc(nets['5g']||'192.168.60.1/24')}</span><span class="pill">${state.lang==='ar'?'شبكة 2.4 جيجاهرتز':'2.4 GHz network'} · ${esc(nets['2g']||'192.168.50.1/24')}</span>`}<span class="pill">${state.lang==='ar'?'الاتصال السلكي':'Wired uplink'} · ${esc(natState==='ready'?'NAT ready':'NAT '+natState)}</span></div><p class="muted">${state.lang==='ar'?'يجب التحقق من سجلات الإقلاع وحركة مرور عميل حقيقي بعد تشغيل الصورة.':'Boot logs and real client traffic still need validation after booting the image.'}</p></section>${wifiUplinkPanel()}<section class="panel col-6 disabled-card"><h2>${t('multiWan')}</h2><p class="disabled-reason">${esc(t('multiWanBlocked'))}</p><button class="btn" disabled>${t('disabled')}</button></section><section class="panel col-12 disabled-card"><h2>${t('bonding')}</h2><p class="disabled-reason">${esc(t('bondingBlocked'))}</p></section>${panel(state.lang==='ar'?'حالة DNS والمسارات':'DNS and routes',factsHtml(live),'col-6')}<details class="diagnostic-details col-6"><summary>${state.lang==='ar'?'تفاصيل الاتصال (للتشخيص)':'Connection details (diagnostics)'}</summary><pre class="code-view">${esc(live.details||t('noData'))}</pre></details></div>`;
  }
  function renderDevices() {
    const clients=state.status?.guest?.clients||[];
    const meters=state.status?.traffic?.clients||[];
    const meterByIp=new Map(meters.map(x=>[x.ip,x]));
    const mode=state.status?.guest?.mode||'split'; const nets=state.status?.guest?.networks||{};
    const fmtBytes=v=>{let n=Number(v)||0;const u=['B','KB','MB','GB'];let i=0;while(n>=1024&&i<u.length-1){n/=1024;i++;}return `${n.toFixed(i?1:0)} ${u[i]}`;};
    const rows=clients.map(c=>{const m=meterByIp.get(c.ip)||{};const day=(m.day_rx_bytes||0)+(m.day_tx_bytes||0), week=(m.week_rx_bytes||0)+(m.week_tx_bytes||0), month=(m.month_rx_bytes||0)+(m.month_tx_bytes||0);const total=Math.max(1,Number(m.rx_bytes||0)+Number(m.tx_bytes||0));const rxPct=Math.max(0,Math.min(100,Math.round(Number(m.rx_bytes||0)*100/total)));return `<tr><td><b>${esc(c.label||c.hostname||'—')}</b><small>${esc(c.hostname||'')}</small><div class="button-row"><input class="small-input" id="label-${esc(String(c.ip||'').replace(/\./g,'-'))}" maxlength="32" placeholder="${state.lang==='ar'?'اسم محلي':'Local label'}" value="${esc(c.label||'')}"><button class="btn small" data-action="client-label" data-ip="${esc(c.ip)}">${state.lang==='ar'?'حفظ الاسم':'Save label'}</button></div></td><td dir="ltr">${esc(c.ip||'—')}<small>${esc(c.band||'')}</small></td><td dir="ltr">${esc(c.mac||'—')}</td><td>${num(c.remaining)} s</td><td>${fmtBytes(m.rx_bytes||0)} ↓<br>${fmtBytes(m.tx_bytes||0)} ↑<div class="usage-bars" role="img" aria-label="RX ${rxPct}% / TX ${100-rxPct}%"><i style="width:${rxPct}%"></i><i style="width:${100-rxPct}%"></i></div><small>${state.lang==='ar'?'اليوم':'Day'}: ${fmtBytes(day)}</small><small>${state.lang==='ar'?'7 أيام':'7d'}: ${fmtBytes(week)}</small><small>${state.lang==='ar'?'30 يوماً':'30d'}: ${fmtBytes(month)}</small>${m.quota_limit_bytes?`<small class=\"${m.quota_exceeded?'quota-over':'quota-ok'}\">${state.lang==='ar'?'حد الفترة':'Quota'}: ${fmtBytes(m.quota_used_bytes||0)} / ${fmtBytes(m.quota_limit_bytes)} (${esc(m.quota_period||'')})</small>`:''}</td><td>${c.paused?`<span class="badge warn">${state.lang==='ar'?'متوقف':'Paused'}</span><button class="btn small" data-action="client-resume" data-ip="${esc(c.ip)}">${state.lang==='ar'?'استئناف':'Resume'}</button>`:`<span class="badge">${state.lang==='ar'?'نشط':'Active'}</span><button class="btn small danger" data-action="client-pause" data-ip="${esc(c.ip)}">${state.lang==='ar'?'إيقاف الإنترنت':'Pause Internet'}</button>`}<button class="btn small" data-action="client-reserve" data-ip="${esc(c.ip)}" data-mac="${esc(c.mac)}" data-host="${esc((c.label||c.hostname||'device').replace(/[^A-Za-z0-9-]/g,'-').slice(0,32))}">${state.lang==='ar'?'حجز IP':'Reserve IP'}</button><button class="btn small" data-action="quota-set" data-ip="${esc(c.ip)}">${state.lang==='ar'?'حد تنبيه':'Set quota alert'}</button>${m.quota_limit_bytes?`<button class="btn small" data-action="quota-clear" data-ip="${esc(c.ip)}">${state.lang==='ar'?'إزالة الحد':'Clear quota'}</button>`:''}</td></tr>`;}).join('');
    const peer=state.apps.control?.devices||{};
    const topology=mode==='unified'?`<div class="stat-card col-6"><small>${state.lang==='ar'?'شبكة LAN موحّدة':'Unified LAN'}</small><strong>192.168.70.0/24</strong><em>br-mesh · wl0 + wl1</em></div><div class="stat-card col-3"><small>${t('band5')}</small><strong>5 GHz</strong><em>same SSID / same LAN</em></div><div class="stat-card col-3"><small>${t('band24')}</small><strong>2.4 GHz</strong><em>same SSID / same LAN</em></div>`:`<div class="stat-card col-3"><small>${t('band5')}</small><strong>${esc(nets['5g']||'192.168.60.0/24')}</strong><em>wl0</em></div><div class="stat-card col-3"><small>${t('band24')}</small><strong>${esc(nets['2g']||'192.168.50.0/24')}</strong><em>wl1</em></div>`;
    return `${heading('devices')}<div class="grid"><div class="stat-card col-3"><small>${t('clients')}</small><strong>${num(clients.length)}</strong><em>DHCP leases</em></div>${topology}<div class="stat-card col-3"><small>${t('status')}</small><strong>${num(state.status?.guest?.lease_count??0)}</strong><em>leases file</em></div></div>${panel(t('clients'),clients.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>${state.lang==='ar'?'اسم الجهاز':'Device'}</th><th>IP / Band</th><th>MAC</th><th>${t('remaining')}</th><th>${state.lang==='ar'?'الاستهلاك':'Usage'}</th><th>${state.lang==='ar'?'التحكم':'Controls'}</th></tr></thead><tbody>${rows}</tbody></table></div>`:`<div class="empty">${t('noLeases')}</div>`,'col-12')}<section class="panel col-12"><h2>${state.lang==='ar'?'قياس استهلاك الأجهزة':'Per-device traffic accounting'}</h2><p class="muted">${state.lang==='ar'?'عدادات IPv4 لكل عميل. العينات كل 30 دقيقة تقريباً لتقليل استهلاك RAM وتبقى حتى 30 يوماً في RAM؛ تنبيهات الحصص قد تتأخر حتى عينة واحدة. يمكنك ضبط حد تنبيه يومي/أسبوعي/30 يوماً؛ التنبيه لا يوقف الاتصال تلقائياً. لا تشمل IPv6 أو حركة LAN المحلية أو ما قبل بدء المحاسب.':'Per-client IPv4 counters. Samples are taken about every 30 minutes to protect RAM and retained for 30 days; quota alerts may lag by one sample. Configure a day/7-day/30-day alert threshold; alerts do not automatically disconnect a client. IPv6, local LAN traffic and pre-accounting traffic are excluded.'}</p><div class="button-row"><button class="btn" data-action="refresh">${t('refresh')}</button></div></section>${panel(state.lang==='ar'?'الأجهزة المرتبطة فعلياً بكل راديو':'Stations associated to each radio',factsHtml(peer),'col-12')}<details class="diagnostic-details col-12"><summary>${state.lang==='ar'?'تفاصيل ارتباط الأجهزة (للتشخيص)':'Radio association details (diagnostics)'}</summary><pre class="code-view">${esc(peer.details||t('noData'))}</pre></details><section class="panel col-12"><h2>${state.lang==='ar'?'اختبار اتصال جهازين فعلياً':'Physical two-client connectivity test'}</h2><ol class="test-steps"><li>${state.lang==='ar'?'اتصل بهاتفين أو حاسوبين بالشبكة نفسها على 5GHz، وانتظر ظهور عنوان IP لكل منهما في جدول الأجهزة.':'Connect two phones or computers to the same 5 GHz SSID and wait until both receive DHCP addresses.'}</li><li>${state.lang==='ar'?'من الجهاز الأول نفّذ ping إلى عنوان IP للجهاز الثاني.':'From Client A, ping Client B’s IP address.'}</li><li>${state.lang==='ar'?'كرر الاختبار على 2.4GHz، ثم بين النطاقين بعد تفعيل الوضع الموحد.':'Repeat on 2.4 GHz, then across bands after enabling unified mode.'}</li></ol><p class="muted">${state.lang==='ar'?'قراءة ap_isolate وحدها لا تثبت مرور الحزم بين جهازين.':'ap_isolate readback alone does not prove peer packet delivery.'}</p></section>`;
  }
  function renderNetwork() {
    const d=state.apps.control?.network||state.apps.network||{}, live=d;
    return `${heading('network')}<div class="inline-note">${esc(t('actionBlocked'))}</div><div class="grid">${panel('Network / UCI status',factsHtml(d),'col-6')}${panel(state.lang==='ar'?'حالة الواجهات الحية':'Live interface inventory',factsHtml(live),'col-6')}<details class="diagnostic-details col-12"><summary>${state.lang==='ar'?'تفاصيل الواجهات والعناوين (للتشخيص)':'Interface and address details (diagnostics)'}</summary><pre class="code-view">${esc(live.details||t('noData'))}</pre></details><section class="panel col-12 disabled-card"><h2>${state.lang==='ar'?'تطبيق إعدادات Ethernet / VLAN / Switch':'Apply Ethernet / VLAN / Switch configuration'}</h2><p class="disabled-reason">${esc(t('actionBlocked'))} ${state.lang==='ar'?'لا يوجد حتى الآن مخطط منافذ موثق يسمح بتطبيق VLAN بأمان.':'No authoritative switch port map is available for safe VLAN writes.'}</p><button class="btn" disabled>${t('disabled')}</button></section></div>`;
  }
  function renderSecurity() {
    const d=state.apps.control?.security||state.apps.security||{}, live=d;
    return `${heading('security')}<div class="inline-note">${esc(t('firewallBlocked'))}</div><div class="button-row"><button class="btn primary" data-action="security-refresh">${state.lang==='ar'?'تشغيل فحص وضع الأمان':'Refresh security posture check'}</button></div><div class="grid">${panel('Firewall / Netfilter API',factsHtml(d),'col-6')}${panel(state.lang==='ar'?'حالة جدار الحماية':'Firewall runtime status',factsHtml(live),'col-6')}<details class="diagnostic-details col-12"><summary>${state.lang==='ar'?'تفاصيل قواعد الحماية (للتشخيص)':'Firewall rule details (diagnostics)'}</summary><pre class="code-view">${esc(live.details||t('noData'))}</pre></details><section class="panel col-12"><h2>${state.lang==='ar'?'تحويل منفذ وارد إلى جهاز':'Port forwarding to a client'}</h2><p class="muted">${esc(state.apps.portForward?.message||'DNAT capability not probed')} · ${state.lang==='ar'?'يعمل فقط إذا دعم تعريف النواة DNAT، وكان مودم الإنترنت يسمح بالاتصال الوارد. قواعد Be Mesh وحدها لا تتجاوز Double NAT.':'Only works when the kernel DNAT target is available and the upstream modem permits inbound traffic. Be Mesh cannot bypass upstream Double NAT.'}</p><div class="form-grid"><div class="field"><label for="pf-proto">Protocol</label><select id="pf-proto"><option value="tcp">TCP</option><option value="udp">UDP</option></select></div><div class="field"><label for="pf-ext">${state.lang==='ar'?'المنفذ الخارجي':'External port'}</label><input id="pf-ext" type="number" min="1" max="65535"></div><div class="field"><label for="pf-ip">Client IP</label><input id="pf-ip" placeholder="192.168.50.120"></div><div class="field"><label for="pf-int">${state.lang==='ar'?'المنفذ الداخلي':'Internal port'}</label><input id="pf-int" type="number" min="1" max="65535"></div></div><div class="button-row"><button class="btn primary" data-action="port-forward-add" ${state.apps.portForward?.available?'':'disabled'}>${state.lang==='ar'?'إضافة تحويل':'Add forwarding'}</button><button class="btn" data-action="port-forward-remove">${state.lang==='ar'?'حذف التحويل':'Remove forwarding'}</button></div></section><section class="panel col-12 disabled-card"><h2>${state.lang==='ar'?'تعديل قواعد الحماية العامة':'General firewall policies'}</h2><p class="disabled-reason">${esc(t('firewallBlocked'))} ${state.lang==='ar'?'يمكن قراءة القواعد الموجودة فقط؛ لا يتم فتح أو إغلاق WAN أو LAN دون اختبار منفصل.':'Rules are inspectable only; WAN/LAN policy changes remain disabled pending separate verification.'}</p><button class="btn" disabled>${t('disabled')}</button></section></div>`;
  }
  function renderSystem() {
    const d=state.apps.control?.system||state.apps.system||{}, live=d;
    return `${heading('system')}<div class="grid"><details class="diagnostic-details col-12"><summary>${state.lang==='ar'?'معلومات الموارد المتقدمة (للتشخيص)':'Advanced resource information (diagnostics)'}</summary>${panel(state.lang==='ar'?'حالة النظام':'System status',factsHtml(d),'col-6')}${panel(state.lang==='ar'?'الموارد والذاكرة':'Resources and memory',factsHtml(live),'col-6')}</details><details class="diagnostic-details col-12"><summary>${state.lang==='ar'?'تفاصيل الموارد والتخزين (للتشخيص)':'Resource and storage details (diagnostics)'}</summary><pre class="code-view">${esc(live.details||t('noData'))}</pre></details><section class="panel col-12"><h2>${state.lang==='ar'?'اسم الجهاز':'Device hostname'}</h2><div class="form-grid"><div class="field"><label for="hostname-value">${state.lang==='ar'?'اسم الجهاز':'Hostname'}</label><input id="hostname-value" maxlength="32" pattern="[A-Za-z0-9-]{1,32}" value="${esc((state.apps.control?.system?.facts||[]).find(f=>f.label==='Hostname')?.value||'ERO1-OpenWrt-RAM')}"></div><div class="field" style="align-self:end"><button class="btn primary" data-action="set-hostname">${state.lang==='ar'?'تطبيق في RAM':'Apply in RAM'}</button></div></div><p class="muted">${state.lang==='ar'?'تغيير اسم المضيف فقط؛ لا يغيّر عناوين الشبكة أو مساراتها ولا يكتب إلى NAND/NVRAM.':'Changes hostname only; no network addresses/routes or flash/NVRAM are touched.'}</p></section><section class="panel col-12"><h2>${state.lang==='ar'?'مزامنة ساعة النظام':'System time synchronization'}</h2><p class="muted">${state.lang==='ar'?'مزامنة لمرة واحدة فقط إذا كانت ntpd وtimeout مثبتتين. لا يغير المنطقة الزمنية ولا يحفظ دائمًا.':'One-shot sync only when ntpd and timeout are installed. No timezone change or persistent write.'}</p><div class="form-grid"><div class="field"><label for="ntp-server">NTP server</label><input id="ntp-server" value="pool.ntp.org" maxlength="253"></div><div class="field" style="align-self:end"><button class="btn primary" data-action="ntp-sync">${state.lang==='ar'?'مزامنة الوقت الآن':'Sync time now'}</button></div></div></section><section class="panel col-12"><h2>${t('repairRuntime')}</h2><p class="muted">${esc(t('repairHint'))}</p><div class="button-row"><button class="btn primary" data-action="repair-runtime">${t('run')}</button></div></section></div>`;
  }
  function renderDiagnostics() {
    const d=state.apps.control?.diagnostics||state.apps.diagnostics||{}, live=d;
    return `${heading('diagnostics')}<div class="grid">${panel('Diagnostics API',factsHtml(d),'col-6')}${panel(state.lang==='ar'?'أدوات الفحص':'Diagnostic tools',factsHtml(live),'col-6')}<section class="panel col-12"><h2>${state.lang==='ar'?'فحص صحة الشبكة الشامل':'Network health check'}</h2><p class="muted">${state.lang==='ar'?'يفحص البوابة والإنترنت الخارجي وDNS بمهل قصيرة دون تغيير المسارات أو إعدادات DNS.':'Checks gateway, external IP reachability and DNS with short timeouts and no configuration changes.'}</p><div class="button-row"><button class="btn primary" data-action="health-check">${state.lang==='ar'?'ابدأ الفحص الشامل':'Run health check'}</button></div><h2>${state.lang==='ar'?'اختبار اتصال محدد':'Targeted connectivity test'}</h2><div class="form-grid"><div class="field"><label for="ping-target">${state.lang==='ar'?'عنوان IP أو اسم مضيف':'IP address or hostname'}</label><input id="ping-target" maxlength="253" value="1.1.1.1" pattern="[A-Za-z0-9.-]{1,253}"></div><div class="field" style="align-self:end"><button class="btn primary" data-action="ping-test">${state.lang==='ar'?'إرسال 3 حزم Ping':'Send 3 ping packets'}</button></div></div><p class="muted">${state.lang==='ar'?'اختبار قراءة فقط بثلاث حزم؛ لا يغيّر إعدادات الشبكة.':'Three-packet read-only connectivity test; it does not change network configuration.'}</p><pre id="ping-result" class="code-view" ${state.lastPing?'':'hidden'}>${esc(state.lastPing)}</pre></section><section class="panel col-12"><h2>${state.lang==='ar'?'تصدير حزمة دعم آمنة':'Export a privacy-filtered support bundle'}</h2><p class="muted">${state.lang==='ar'?'تجمع معلومات تشخيصية محدودة؛ تستبعد كلمات المرور ومفاتيح SSH وإعدادات network/rpcd وبيانات معايرة Broadcom. لا تُدرج سجل DNS الذي قد يكشف المواقع المطلوبة. الملف محفوظ مؤقتًا بصلاحية 600.':'Collects bounded diagnostics; excludes passwords, SSH keys, network/rpcd config and Broadcom calibration. DNS query logs are excluded to protect browsing privacy. The RAM file is mode 0600.'}</p><button class="btn primary" data-action="support-create">${state.lang==='ar'?'إنشاء وتنزيل حزمة الدعم':'Create and download support bundle'}</button></section>${panel(state.lang==='ar'?'آخر رسائل النواة والنظام (محدودة)':'Recent kernel/system log tail (bounded)',`<pre class="code-view">${esc(live.details||t('noData'))}</pre>`,'col-12')}<section class="panel col-12"><h2>${t('repairRuntime')}</h2><p class="muted">${esc(t('repairHint'))}</p><div class="button-row"><button class="btn primary" data-action="repair-runtime">${t('run')}</button></div></section></div>`;
  }
  function renderBackup() {
    const d=state.apps.backup||{}, backups=Array.isArray(d.backups)?d.backups:[];
    const options=backups.map(b=>`<option value="${esc(b.name)}">${esc(b.name)} · ${num(b.size)} bytes · ${esc(b.sha||'')}</option>`).join('');
    const list=backups.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>File</th><th>Size</th><th>SHA-256</th><th>${state.lang==='ar'?'تنزيل':'Download'}</th></tr></thead><tbody>${backups.map(b=>`<tr><td>${esc(b.name)}</td><td>${num(b.size)}</td><td dir="ltr">${esc(b.sha||'')}</td><td><button class="btn small" data-action="backup-download" data-name="${esc(b.name)}">${state.lang==='ar'?'تنزيل النسخة':'Download backup'}</button></td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">${t('noRecords')}</div>`;
    const restore=state.restore?`<div class="inline-note">${esc(state.restore.message||'')}<br><b dir="ltr">${esc(state.restore.challenge||'')}</b></div><div class="field"><label for="restore-challenge">${t('restoreChallenge')}</label><input id="restore-challenge" autocomplete="off"></div><div class="button-row"><button class="btn danger" data-action="restore-apply" data-name="${esc(state.restore.name)}">${t('applyRestore')}</button><button class="btn" data-action="restore-cancel">${t('cancel')}</button></div>`:'';
    return `${heading('backup')}<div class="inline-note">${esc(t('backupHint'))}</div><div class="grid"><section class="panel col-6"><h2>${t('backupCreate')}</h2><p class="muted">${esc(d.message||t('backupHint'))}</p><button class="btn primary" data-action="backup-create">${t('run')}</button></section><section class="panel col-6"><h2>${t('planRestore')}</h2><div class="field"><label>${t('selectBackup')}</label><select id="backup-select"><option value="">—</option>${options}</select></div><div class="button-row"><button class="btn gold" data-action="restore-plan">${t('planRestore')}</button></div>${restore}</section><section class="panel col-12"><h2>${state.lang==='ar'?'مقارنة نسختين':'Compare two backups'}</h2><div class="form-grid"><div class="field"><label for="backup-a">${state.lang==='ar'?'النسخة الأولى':'Backup A'}</label><select id="backup-a"><option value="">—</option>${options}</select></div><div class="field"><label for="backup-b">${state.lang==='ar'?'النسخة الثانية':'Backup B'}</label><select id="backup-b"><option value="">—</option>${options}</select></div></div><button class="btn" data-action="backup-compare">${state.lang==='ar'?'مقارنة الإعدادات':'Compare configuration'}</button><pre class="code-view" ${state.backupDiff?'':'hidden'}>${esc(state.backupDiff)}</pre><p class="muted">${state.lang==='ar'?'تعرض فروق المحتوى المحدودة بعد تنقيح أسطر الأسرار، مع استثناء network/rpcd والملفات الحساسة.':'Shows bounded, secret-redacted content diffs; network/rpcd and sensitive files are excluded.'}</p></section></div>${panel(t('backupList'),list,'col-12')}`;
  }
  function renderFiles() {
    const d=state.apps.files||{};
    return `${heading('files')}<div class="inline-note info">${esc(t('filesReadOnly'))}</div><section class="panel col-12"><div class="form-grid"><div class="field"><label for="file-path">${t('path')}</label><input id="file-path" value="${esc(state.filesPath)}" placeholder="/etc/config"></div><div class="field" style="align-self:end"><button class="btn primary" data-action="files-list">${t('browse')}</button></div></div><div class="form-grid" style="margin-top:12px"><div class="field"><label for="file-search-query">${state.lang==='ar'?'بحث نصي داخل ملفات الإعدادات':'Search configuration files'}</label><input id="file-search-query" maxlength="64" placeholder="network / dhcp / dns"></div><div class="field" style="align-self:end"><button class="btn" data-action="files-search">${state.lang==='ar'?'بحث محدود':'Search'}</button></div></div><div class="pill-list">${state.fileSearchResults.map(x=>`<span class="pill">${esc(x.path)}:${num(x.line)}</span>`).join('')}</div><div id="file-list" class="pill-list" style="margin-top:14px">${state.filesEntries.map(e=>`<button class="btn" data-action="${e.type==='directory'?'files-dir':'files-read'}" data-path="${esc((state.filesPath.replace(/\/$/,'')+'/'+e.name))}">${e.type==='directory'?'▰':'▤'} ${esc(e.name)}</button>`).join('')}</div><div id="file-view" style="margin-top:14px">${state.fileContent?`<h3>${t('fileContents')} · ${esc(state.fileReadPath||'')}</h3><pre class="code-view">${esc(state.fileContent)}</pre>`:`<div class="empty">${t('chooseFile')}</div>`}</div></section>`;
  }
  function renderUsb() {
    const d=state.apps.usb||state.apps.control?.usb||{}, diag=state.apps.control?.diagnostics||{};
    const filesystems=(d.capabilities?.filesystems||[]).map(fs=>`<span class="pill">${esc(fs.id)} · ${fs.mount_available?t('active'):t('unsupported')} · ${fs.format_available?(state.lang==='ar'?'تهيئة متاحة':'format available'):(state.lang==='ar'?'التهيئة غير متاحة':'format unavailable')}</span>`).join('');
    const disks=(d.disks||[]).map(disk=>`<div class="fact"><span>${esc(disk.dev||'USB')}</span><b>${num(disk.size_bytes)} B · ${(disk.partitions||[]).length} ${state.lang==='ar'?'قسم':'partitions'}</b></div>`).join('');
    const disabledActions=`<div class="button-row"><button class="btn" disabled>Mount / تركيب</button><button class="btn" disabled>Unmount / إزالة آمنة</button><button class="btn" disabled>Format / تهيئة</button><button class="btn" disabled>New GPT</button><button class="btn" disabled>New MBR</button></div>`;
    return `${heading('usb')}<div class="inline-note error">${esc(t('usbDisabled'))}</div>${panel('USB backend status',factsHtml(d),'col-12')}<section class="panel col-12"><h2>${state.lang==='ar'?'أنظمة الملفات والقدرات':'Filesystems and capabilities'}</h2><div class="pill-list">${filesystems||`<span class="pill">USB Host ${t('unsupported')}</span>`}</div><div class="fact-list" style="margin-top:12px">${disks||`<div class="fact"><span>${state.lang==='ar'?'الأقراص المكتشفة':'Detected disks'}</span><b>${t('noRecords')}</b></div>`}</div></section><section class="panel col-12 disabled-card"><h2>${state.lang==='ar'?'أوامر التخزين القديمة من LuCI':'Legacy LuCI storage controls'}</h2><p class="disabled-reason">${esc(t('usbDisabled'))} لا يتم إرسال أي أمر mount أو umount أو mkfs أو partition إلى الجهاز في هذه الحالة.</p>${disabledActions}</section><details class="diagnostic-details col-12"><summary>${state.lang==='ar'?'تفاصيل توافق USB (للتشخيص)':'USB compatibility details (diagnostics)'}</summary>${factsHtml(diag)}</details>`;
  }
  function renderModule(page) {
    const d=state.apps.control?.[page]||{};
    const descriptions={
      bridge:{ar:'جسور L2 وعضوية الراديوين. الدمج الوحيد المعتمد يتم من مفتاح Wi-Fi الموحّد؛ eth0 ممنوع من الجسر.',en:'Layer-2 bridges and radio membership. The unified Wi-Fi switch is the only supported bridge action; eth0 is never admitted.'},
      dhcp:{ar:'تحكم في خادم DHCP لكل نطاق على حدة، مع تعديل المدى ومدة الإيجار وDNS المحلي. الإيقاف يوقف توزيع العناوين الجديدة لذلك النطاق فقط، ولا يوقف DNS.',en:'Control DHCP independently per Wi-Fi scope, adjust pool/lease and DNS. Disabling stops new leases only for that scope; DNS remains active.'},
      routing:{ar:'المسارات والبوابات والجيران وقواعد التوجيه. eth0 يبقى مسار الإدارة الافتراضي؛ إضافة مسارات بديلة محجوبة.',en:'Routes, gateways, neighbors and policy rules. eth0 remains the management default route; route writes are disabled.'},
      qos:{ar:'مراقبة واجهات IFB وواجهات الجدولة. لا يتم تفعيل قيود سرعة حتى يثبت وجود tc ويدعم التعريف حركة shaping.',en:'IFB and traffic scheduler monitoring. Rate limits stay disabled until tc and driver shaping support are verified.'},
      services:{ar:'خدمات النظام والعمليات ومهام الإقلاع. لا توجد أزرار توقف خدمات قد تفصل جلسة الإدارة.',en:'System services, processes and boot tasks. Stop/restart controls that could disconnect management are not exposed.'},
      users:{ar:'حسابات النظام ومنافذ الإدارة وخدمات SSH/RPC. كلمات المرور ومفاتيح الدخول ورموز الجلسات لا تظهر في التقرير.',en:'System accounts, management ports and SSH/RPC services. Passwords, private keys and session tokens are never displayed.'}
    };
    const c=descriptions[page]||{ar:'بيانات قراءة مباشرة من النظام.',en:'Live read-only system inventory.'};
    const details=d.details||d.message||t('noData');
    const routingExtra=page==='routing'?`<section class="panel col-12"><h2>${state.lang==='ar'?'مسارات ثابتة مؤقتة عبر Wi-Fi':'RAM-only static routes via Wi-Fi'}</h2><p class="muted">${state.lang==='ar'?'تُسمح فقط عبر بوابة داخل شبكة Wi-Fi النشطة، ولا يمكن إنشاء default route أو تغيير eth0. أضف شبكة وجهة CIDR وبوابة Wi-Fi.':'Only Wi-Fi-side gateways in the active Be Mesh subnet are accepted. Default routes and eth0 changes are blocked.'}</p><div class="form-grid"><div class="field"><label for="route-cidr">Destination CIDR</label><input id="route-cidr" value="10.20.0.0/16" maxlength="18"></div><div class="field"><label for="route-gateway">Wi-Fi gateway</label><input id="route-gateway" value="192.168.60.2" maxlength="15"></div></div><div class="button-row"><button class="btn primary" data-action="route-add">${state.lang==='ar'?'إضافة المسار':'Add route'}</button><button class="btn danger" data-action="route-remove">${state.lang==='ar'?'إزالة مسار':'Remove route'}</button></div><details class="diagnostic-details"><summary>${state.lang==='ar'?'تفاصيل المسارات (للتشخيص)':'Route details (diagnostics)'}</summary><pre class="code-view">${esc(state.apps.staticRoutes?.details||'')}</pre></details><p class="muted">${state.lang==='ar'?'تُحفظ ملكية المسارات داخل /tmp فقط، وتختفي بعد الإقلاع.':'Route ownership is RAM-only and disappears on reboot.'}</p></section>`:'';
    const extra=page==='bridge'?`<section class="panel col-12"><h2>${state.lang==='ar'?'وضع الشبكتين':'Wi-Fi network mode'}</h2><p class="muted">${state.lang==='ar'?'لتغيير وضع الجسر استخدم صفحة Wi-Fi. الدمج ينقل wl0 وwl1 فقط إلى br-mesh ويوقف الاسمين المنفصلين.':'Change the bridge mode in Wi-Fi. Unified mode places only wl0 and wl1 in br-mesh and replaces both split SSIDs.'}</p><div class="button-row"><button class="btn primary" data-page="wireless">${state.lang==='ar'?'فتح إعداد Wi-Fi':'Open Wi-Fi settings'}</button></div></section>`:'';
    const dhcpExtra=page==='dhcp'?(()=>{
      const dh=state.apps.dhcpSettings||{}, mode=dh.mode||state.status?.guest?.mode||'split';
      const servers=dh.servers||{}, pools=dh.pools||{}, legacy=dh.pool||{}, dns=dh.dns||{};
      const aps=state.status?.wifi?.aps||{};
      const ssid5=aps['5g']?.ssid||'شبكة 5 جيجاهرتز';
      const ssid2=aps['2g']?.ssid||'شبكة 2.4 جيجاهرتز';
      const enabledLabel=state.lang==='ar'?'يعمل':'Enabled', disabledLabel=state.lang==='ar'?'متوقف':'Disabled';
      const poolCard=(scope,title,network,ssid)=>{
        const pool=pools[scope]||(scope==='wl0'?legacy:null)||{start:100,end:180,hours:12};
        const enabled=servers[scope]!==false;
        return `<article class="scope-card dhcp-pool-card">
          <div class="scope-card-top"><div><span class="eyebrow">DHCP</span><h3>${esc(title)}</h3><small class="dhcp-ssid">${esc(ssid)}</small></div><span class="badge ${enabled?'':'warn'}">${enabled?enabledLabel:disabledLabel}</span></div>
          <div class="dhcp-network-label" dir="ltr">${network}</div>
          <div class="dhcp-pool-fields"><div class="field"><label for="dhcp-start-${scope}">${state.lang==='ar'?'بداية العناوين':'First address'}</label><input id="dhcp-start-${scope}" type="number" inputmode="numeric" min="2" max="253" value="${num(pool.start??100)}"></div><div class="field"><label for="dhcp-end-${scope}">${state.lang==='ar'?'نهاية العناوين':'Last address'}</label><input id="dhcp-end-${scope}" type="number" inputmode="numeric" min="3" max="254" value="${num(pool.end??180)}"></div><div class="field"><label for="dhcp-hours-${scope}">${state.lang==='ar'?'مدة الحجز (ساعة)':'Lease (hours)'}</label><input id="dhcp-hours-${scope}" type="number" min="1" max="72" value="${num(pool.hours??12)}"></div></div>
          <div class="pool-preview" dir="ltr">${network.replace(/\.1\/24$/,'')}.${num(pool.start??100)} – ${network.replace(/\.1\/24$/,'')}.${num(pool.end??180)}</div>
          <div class="button-row"><button class="btn primary" data-action="dhcp-save" data-scope="${scope}">${state.lang==='ar'?'حفظ مدى هذه الشبكة':'Save this network pool'}</button><button class="btn ${enabled?'danger':'primary'}" data-action="dhcp-server-toggle" data-scope="${scope}" data-next="${enabled?'off':'on'}">${enabled?(state.lang==='ar'?'إيقاف DHCP':'Disable DHCP'):(state.lang==='ar'?'تشغيل DHCP':'Enable DHCP')}</button></div>
        </article>`;
      };
      const poolsHtml=mode==='unified'
        ? poolCard('br-mesh',state.lang==='ar'?'الشبكة الموحدة':'Unified network','192.168.70.1/24',aps['5g']?.ssid||aps['2g']?.ssid||'Be Mesh')
        : `${poolCard('wl0',state.lang==='ar'?'شبكة 5 جيجاهرتز':'5 GHz network','192.168.60.1/24',ssid5)}${poolCard('wl1',state.lang==='ar'?'شبكة 2.4 جيجاهرتز':'2.4 GHz network','192.168.50.1/24',ssid2)}`;
      const dnssecSupported=state.apps.control?.dhcp?.facts?.some(f=>String(f.label||'').toLowerCase().includes('dnssec')&&String(f.value||'').toLowerCase().includes('supported'))||false;
      return `<section class="panel col-12 dhcp-scopes-panel"><div class="panel-head"><div><p class="eyebrow">DHCP · NETWORK POOLS</p><h2>${state.lang==='ar'?'توزيع العناوين لكل شبكة':'Address pool for each network'}</h2></div><span class="badge">${mode==='unified'?(state.lang==='ar'?'مدى واحد':'One pool'):(state.lang==='ar'?'مديان مستقلان':'Two independent pools')}</span></div><p class="muted">${state.lang==='ar'?'عدّل بداية ونهاية العناوين ومدة الحجز لكل شبكة بشكل مستقل. مثال: 11 إلى 21 يعني أن الشبكة ستوزع 192.168.x.11 حتى 192.168.x.21. لا يتغير عنوان الراوتر أو منفذ الإدارة.':'Set the start, end and lease duration separately for each Wi-Fi network. Example: 11–21 assigns 192.168.x.11 through 192.168.x.21. Router and management addresses are unchanged.'}</p><div class="scope-grid">${poolsHtml}</div><p class="muted">${state.lang==='ar'?'تُرفض القيم غير الصحيحة أو المتداخلة مع عنوان الراوتر، ويُعاد الإعداد السابق تلقائياً إذا فشل dnsmasq. جميع التغييرات مؤقتة في RAM.':'Invalid values and the router address are rejected. If dnsmasq fails, the previous settings are restored automatically. Changes are RAM-only.'}</p></section>
      <section class="panel col-6"><div class="panel-head"><h2>${state.lang==='ar'?'خوادم DNS للإنترنت':'Upstream DNS servers'}</h2><span class="badge">${dns.custom?(state.lang==='ar'?'مخصصة':'Custom'):(state.lang==='ar'?'تلقائية':'Automatic')}</span></div><div class="form-grid"><div class="field"><label for="dns-primary">DNS 1</label><input id="dns-primary" value="${esc(dns.primary||'1.1.1.1')}" inputmode="decimal"></div><div class="field"><label for="dns-secondary">DNS 2</label><input id="dns-secondary" value="${esc(dns.secondary||'8.8.8.8')}" inputmode="decimal"></div></div><div class="button-row"><button class="btn primary" data-action="dns-save">${state.lang==='ar'?'حفظ DNS':'Save DNS'}</button><button class="btn" data-action="dns-reset">${state.lang==='ar'?'تلقائي من الإنترنت':'Use automatic DNS'}</button></div></section>
      <section class="panel col-6"><div class="panel-head"><h2>${state.lang==='ar'?'أسماء محلية للأجهزة':'Local device names'}</h2><span class="badge">DNS</span></div><div class="form-grid"><div class="field"><label for="dns-host-name">${state.lang==='ar'?'اسم الجهاز':'Device name'}</label><input id="dns-host-name" maxlength="32" placeholder="nas"></div><div class="field"><label for="dns-host-ip">IPv4</label><input id="dns-host-ip" maxlength="15" placeholder="192.168.60.10"></div></div><div class="button-row"><button class="btn primary" data-action="dns-host-save">${state.lang==='ar'?'إضافة':'Add'}</button><button class="btn" data-action="dns-host-remove">${state.lang==='ar'?'حذف':'Remove'}</button></div></section>
      <details class="panel col-12 dhcp-advanced"><summary>${state.lang==='ar'?'خيارات DNS المتقدمة والتشخيص':'Advanced DNS and diagnostics'}</summary><div class="setting-row"><div><b>${state.lang==='ar'?'سجل استعلامات DNS':'DNS query log'}</b><small>${state.lang==='ar'?'اختياري ومحدود في RAM وقد يكشف النطاقات التي يطلبها العملاء.':'Optional and RAM-bounded; may reveal domains requested by clients.'}</small></div><div class="button-row"><button class="btn" data-action="dns-query-log-on">On</button><button class="btn" data-action="dns-query-log-off">Off</button></div></div><div class="setting-row"><div><b>DNSSEC</b><small>${dnssecSupported?(state.lang==='ar'?'يتطلب trust anchor':'Requires trust anchor'):(state.lang==='ar'?'غير مدعوم في dnsmasq الحالي':'Not supported by current dnsmasq')}</small></div><span class="badge warn">${dnssecSupported?(state.lang==='ar'?'مشروط':'Conditional'):(state.lang==='ar'?'غير مدعوم':'Unsupported')}</span></div><p class="muted">${esc(dh.message||'')}</p></details>`;
    })():'';
    const qosExtra=page==='qos'?`<section class="panel col-12 disabled-card"><h2>${state.lang==='ar'?'مدير السرعة والأولويات':'Bandwidth and priority manager'}</h2><div class="config-grid">${['حد سرعة التنزيل لكل جهاز','حد سرعة الرفع لكل جهاز','أولوية الألعاب','أولوية المكالمات','تقسيم عادل','قواعد DSCP','IFB ingress','جدولة CAKE / HTB'].map(x=>`<article class="config-item"><span>${x}</span><small>${state.lang==='ar'?'غير مطبّق: tc غير مثبت/غير متحقق':'Not applied: tc availability/support is unverified'}</small></article>`).join('')}</div></section>`:'';
    const userExtra=page==='users'?`<section class="panel col-12"><h2>${state.lang==='ar'?'تسجيل الدخول وكلمة مرور المدير':'Administrator login and password'}</h2><div class="inline-note warn">${state.lang==='ar'?'اسم المستخدم ثابت root. كلمة المرور الافتراضية root ضعيفة جدًا؛ غيّرها فورًا. التغيير مؤقت في RAM ويعود الافتراضي عند الإقلاع التالي ضمن سياسة RAM-only.':'Username is fixed as root. The default password root is weak; change it now. In RAM-only mode, the default is restored on the next boot.'}</div><div class="password-panel"><div class="field"><label for="password-current">${state.lang==='ar'?'كلمة المرور الحالية':'Current password'}</label><input id="password-current" type="password" autocomplete="current-password"></div><div class="field"><label for="password-new">${state.lang==='ar'?'كلمة المرور الجديدة':'New password'}</label><input id="password-new" type="password" autocomplete="new-password" minlength="8" maxlength="64"></div><div class="field"><label for="password-confirm">${state.lang==='ar'?'تأكيد كلمة المرور الجديدة':'Confirm new password'}</label><input id="password-confirm" type="password" autocomplete="new-password" minlength="8" maxlength="64"></div></div><div class="button-row"><button class="btn primary" data-action="password-change">${state.lang==='ar'?'حفظ كلمة المرور الجديدة':'Change administrator password'}</button></div><p class="muted">${state.lang==='ar'?'يتم التحقق من كلمة المرور الحالية، ثم اختبار الجديدة قبل تأكيد التغيير. لا تُحفظ كلمات المرور في المتصفح أو السجلات.':'The current password is checked and the new password is tested before success is reported. Passwords are not stored in browser storage or logs.'}</p></section>`:'';
    return `${heading(page)}<div class="inline-note info">${esc(state.lang==='ar'?c.ar:c.en)}</div><div class="grid">${panel(state.lang==='ar'?'مؤشرات الحالة':'Live status',factsHtml(d),'col-12')}<details class="diagnostic-details col-12"><summary>${state.lang==='ar'?'تفاصيل تقنية لهذا القسم (للتشخيص)':'Technical details for this section (diagnostics)'}</summary><pre class="code-view">${esc(details)}</pre></details>${extra}${routingExtra}${dhcpExtra}${qosExtra}${userExtra}</div>`;
  }
  function renderAdvanced() {
    const d=state.apps.control?.advanced||{};
    const cards=[
      ['UCI configuration','/etc/config','names/sections only in live summary; secrets redacted'],
      ['UBUS API','ubus list','object inventory from the running firmware'],
      ['rpcd ACL','/usr/share/rpcd/acl.d','ACL file count; secret and key content not returned'],
      ['Automation','cron / hotplug','inventory only; no automatic disruptive jobs'],
      ['Factory protected data','SROM / PA / board data','never edited by this RAM image'],
      ['Firmware / storage','CFE / NAND / UBI','permanent update path intentionally absent']
    ];
    return `${heading('advanced')}<div class="inline-note info">${state.lang==='ar'?'هذه الصفحة مخصصة للتوافق المتقدم. البيانات الداخلية التفصيلية مخفية افتراضياً وتظهر من التشخيص عند الحاجة.':'Advanced compatibility tools. Low-level inventories stay hidden unless opened for diagnostics.'}</div><details class="diagnostic-details"><summary>${state.lang==='ar'?'عرض معلومات التوافق المتقدمة':'Show advanced compatibility information'}</summary><div class="grid">${panel(state.lang==='ar'?'حالة واجهات الإدارة':'Management API status',factsHtml(d),'col-6')}${panel(state.lang==='ar'?'جرد التوافق':'Compatibility inventory',`<div class="config-grid">${cards.map(c=>`<article class="config-item"><span>${esc(c[0])}</span><b>${esc(c[1])}</b><small>${esc(c[2])}</small></article>`).join('')}</div>`,'col-6')}<pre class="code-view">${esc(d.details||t('noData'))}</pre></div></details><section class="panel"><h2>${state.lang==='ar'?'التشخيص والإصلاح':'Diagnostics and repair'}</h2><p class="muted">${state.lang==='ar'?'للتفاصيل التقنية والسجلات انتقل إلى قسم التشخيص والإصلاح.':'For technical details and logs, use Diagnostics and Repair.'}</p><button class="btn" data-page="diagnostics">${state.lang==='ar'?'فتح التشخيص':'Open diagnostics'}</button></section>`;
  }
  function renderSettingMatrix(page) {
    const ar = state.lang === 'ar';
    const rows = {
      wireless: [
        ['حالة wl0 / 5GHz','Live','BSS وSSID والقناة وخصائص الحماية من wlctl.'],
        ['حالة wl1 / 2.4GHz','Live','BSS وSSID والقناة وخصائص الحماية من wlctl.'],
        ['نمط شبكتين / شبكة موحدة','Runtime action','زر واحد؛ وضع Split افتراضي، ولا تظهر ثلاثة SSID.'],
        ['تغيير SSID','Runtime action','تغيير مؤقت في RAM مع قراءة الاسم بعد التطبيق.'],
        ['عزل العملاء ap_isolate','Needs test','إعادة طلب 0 وقراءة القيمة الفعلية؛ لا ضمان لاتصال Peer.'],
        ['WPA2 / كلمة المرور','Blocked','set_pmk أعاد Unsupported في تعريف Broadcom.'],
        ['القناة وعرض النطاق','Read only','قنوات الإقلاع المثبتة فقط؛ لا تغيير حتى اختبار كل نطاق.'],
        ['Wi-Fi WAN / APSTA','Blocked','التزامن بين STA وAP غير مثبت على الراديوين.']
      ],
      internet: [
        ['Ethernet uplink / eth0','Live','عنوان IP والبوابة والمسار الافتراضي من الحالة الحالية.'],
        ['DHCP client على Ethernet','Live','يُستهلك مسار وDNS الحاليان دون تعديل eth0.'],
        ['DNS relay / dnsmasq','Runtime','إعداد خاص بـBe Mesh مع ملف leases في RAM.'],
        ['NAT للمستخدمين اللاسلكيين','Runtime','شبكات Wi-Fi فقط باتجاه eth0؛ يحتاج اختبار مرور عميل فعلي.'],
        ['Wi-Fi WAN / Repeater uplink','Blocked','APSTA والـSTA لم يثبتا بعد.'],
        ['Failover / أولوية WAN','Blocked','لا توجد آلية صحة/تراجع تم التحقق منها.'],
        ['Multi-WAN Load balance','Blocked','لا توجد واجهة Wi-Fi WAN معتمدة.'],
        ['تجميع سرعة اتصال واحد','Not implemented','يحتاج طرفاً بعيداً يدعم multipath؛ ليس دمج SSID.']
      ],
      devices: [
        ['DHCP leases','Live','قائمة عناوين IP وMAC وHostname ومدة العقد.'],
        ['wl0 associated stations','Live','قائمة العملاء المرتبطين فعلياً بنطاق 5GHz.'],
        ['wl1 associated stations','Live','قائمة العملاء المرتبطين فعلياً بنطاق 2.4GHz.'],
        ['حالة عزل Peer','Live / needs test','قراءة ap_isolate لكل راديو وسجل المحاولة.'],
        ['Pause / Resume Internet','Runtime action','إيقاف/استئناف IPv4 إلى eth0 لعميل نشط في DHCP؛ التحكم الفوري فقط، لا جدول زمني أو حجب Wi-Fi/MAC.'],
        ['تسمية الأجهزة محلياً وحجز DHCP','Runtime action','تسمية العرض في RAM، وحجز MAC/IP/hostname مع فحص dnsmasq والتراجع.'],
        ['استهلاك كل عميل','Runtime accounting','عدادات IPv4 لكل عقدة نشطة؛ يوم/7 أيام/30 يوماً في RAM، ولا تشمل IPv6 أو LAN المحلي.'],
        ['اختبار جهازين','Manual hardware test','اختبار ping من عميل إلى آخر على نفس النطاق ثم عبر النطاقين.']
      ],
      network: [
        ['واجهات eth0 / wl0 / wl1 / bcmsw','Live','حالة الواجهة والعناوين والعدادات.'],
        ['IPv4 / IPv6 address','Read only','قراءة من ip/sysfs؛ تغيير eth0 محظور.'],
        ['MAC / MTU / Link state','Read only','معلومات الواجهات المتاحة من sysfs.'],
        ['Ethernet WAN role','Blocked','لا يوجد منفذ WAN مستقل مثبت؛ eth0 هو مسار الإدارة الحالي.'],
        ['Port map / PHY details','Read only','خريطة السويتش غير مكتملة في جرد FIX10.'],
        ['Aliases / VLAN interfaces','Preview','إضافة واجهات جديدة تحتاج خريطة منافذ واسترجاعاً.'],
        ['Bridge membership','Live','يعرض الأعضاء الفعليين ويتحقق من بقاء eth0 خارج br-mesh.'],
        ['إعادة تشغيل الشبكة','Blocked','إعادة تشغيل الشبكة قد تقطع قناة الإدارة.']
      ],
      bridge: [
        ['br-mesh membership','Live','الوضع الموحد يضم wl0 وwl1 فقط.'],
        ['حماية eth0 من الجسر','Guarded','رفض التفعيل عند اكتشاف eth0 أو عضو غير متوقع.'],
        ['Split / Unified topology','Runtime action','يتم عبر زر Wi-Fi فقط مع محاولة تراجع.'],
        ['STP / RSTP','Read only / unsupported','لا نغير حالة STP دون فحص دعم الجسر والنواة.'],
        ['VLAN filtering','Blocked','خريطة منفذ Broadcom غير موثقة.'],
        ['802.1Q VLANs','Blocked','لا توجد عملية تطبيق/استرجاع مُختبرة.'],
        ['Multicast snooping','Preview','حالة القراءة فقط؛ لا تعديل.'],
        ['FDB / MAC learning','Read only','عرض جدول الجسر عند توفر brctl.']
      ],
      dhcp: [
        ['dnsmasq process','Live','قراءة PID وسطر تشغيل الخدمة المملوكة لـBe Mesh.'],
        ['Per-scope DHCP enable/disable','Runtime action','إيقاف/تشغيل التوزيع لكل نطاق Wi-Fi مستقلاً، مع إبقاء DNS والراديوين.'],
        ['Active DHCP pool','Live','نطاقان منفصلان أو نطاق موحد واحد وفق وضع Wi-Fi.'],
        ['Lease duration','Runtime action','قابلة للتعديل من 1 إلى 72 ساعة مع اختبار dnsmasq وrollback.'],
        ['Static DHCP reservations','Runtime action','حجوزات MAC/IP/hostname في RAM مع اختبار dnsmasq وتراجع.'],
        ['Local device DNS names','Runtime action','اسم مضيف للحجز واسم عرض محلي في قائمة الأجهزة.'],
        ['Upstream DNS primary/fallback','Runtime action','خادمان IPv4 مخصصان مع reset إلى resolver Ethernet.'],
        ['DHCP pool / lease time','Runtime action','نطاق 100–180 ومدة 1–72 ساعة مع تحقق dnsmasq.'],
        ['DHCPv6 / RA / NDP','Read only','لا توجد عملية تهيئة IPv6 موثقة لهذه الشبكات.'],
        ['PXE / TFTP / Boot options','Preview','تُعرض كخيارات مستقبلية؛ لا خدمة PXE مفعلة.']
      ],
      routing: [
        ['Default route','Live','المسار الحالي عبر eth0 محفوظ دون تعديل.'],
        ['Connected routes','Live','شبكات واجهات الراديو والجسر.'],
        ['Neighbor / ARP table','Live','جدول الجيران المتاح من ip neigh.'],
        ['Policy routing rules','Live','قراءة ip rule.'],
        ['Static routes via Wi-Fi','Runtime action','مسارات غير افتراضية عبر بوابة Wi-Fi النشطة فقط؛ ملكية RAM وقراءة رجوع، وeth0/default محميان.'],
        ['Multiple routing tables','Preview','غير مفعّلة في التصميم الحالي.'],
        ['IPv6 routing','Read only','لا تعديل لمسارات IPv6.'],
        ['Failover health checks','Blocked','يتطلب WAN لاسلكياً صالحاً واختبار hysteresis.']
      ],
      qos: [
        ['IFB0 / IFB1','Live','حالة واجهات التحويل.'],
        ['tc qdisc / class','Conditional read','يقرأ عند وجود tc؛ لا يضيف قواعد.'],
        ['Per-device rate limits','Blocked','تطبيق السرعات لم يختبر على تعريف الشبكة.'],
        ['Upload / download shaping','Blocked','لا توجد عملية حفظ/تراجع لـtc مثبتة.'],
        ['SQM / CAKE / HTB','Preview','يحتاج مطابقة الوحدات مع kernel 4.1.51.'],
        ['DSCP / traffic priority','Preview','تحليل فقط إلى حين اختبار netfilter والـqdisc.'],
        ['Gaming / voice priority','Preview','ملفات أولوية غير مطبقة.'],
        ['Per-client traffic counters','Runtime accounting','عدادات IPv4 لكل DHCP lease؛ لا shaping أو حصص بيانات.']
      ],
      security: [
        ['Firewall filter table','Live read','قواعد القراءة من runtime netfilter الخاص.'],
        ['NAT / masquerade','Live read','قواعد NAT للشبكات اللاسلكية باتجاه eth0.'],
        ['Client-to-client policy','Needs test','سلوك Broadcom ap_isolate ما زال غير مؤكد.'],
        ['WAN input / forwarding','Blocked','لا تغيير لسياسات WAN/LAN قبل خطة استعادة.'],
        ['Port forwarding','Conditional runtime','قواعد DNAT مملوكة ومقيدة مع readback/remove؛ لم تختبر على الراوتر.'],
        ['MAC allow / deny','Disabled','لا قيود MAC على إعداد الإقلاع المفتوح.'],
        ['Conntrack / helpers','Conditional read','يظهر فقط إن كانت واجهة النواة موجودة.'],
        ['DoS / SYN flood / DNS rebind','Preview','لا تفعيل لسياسات جديدة دون اختبار توافق.']
      ],
      services: [
        ['uhttpd / LuCI web','Live','حالة PID ومستمعي HTTP/HTTPS عند توافر netstat.'],
        ['rpcd / ubus','Live','حالة خدمة التحكم ومخزون الواجهات.'],
        ['Dropbear SSH','Live read','حالة الخدمة ومنفذ الإدارة دون كشف المفاتيح.'],
        ['dnsmasq','Live read','خدمة DNS/DHCP الخاصة بـBe Mesh.'],
        ['NTP one-shot sync','Conditional runtime','مزامنة لمرة واحدة إذا توفرت ntpd وtimeout؛ لا تغيير منطقة زمنية ولا حفظ دائم.'],
        ['Cron / scheduled jobs','Read only','لا محرر cron عام؛ جدولة Wi-Fi المسماة متاحة عبر health monitor.'],
        ['Startup / hotplug','Read only','قائمة الخدمات دون أوامر إيقاف.'],
        ['mDNS / UPnP / printer share','Preview','لا تظهر الخدمات غير المثبتة كخدمات فعالة.']
      ],
      users: [
        ['Admin session','Live','جلسة RPC محدودة المهلة.'],
        ['System accounts','Live read','أسماء الحسابات وUID فقط؛ دون hashes.'],
        ['SSH / web listeners','Live','منافذ الإدارة الظاهرة من netstat.'],
        ['Root password change','Runtime action','كلمة المرور الحالية والجديدة والتأكيد؛ يتم اختبار الدخول الجديد والتراجع إذا فشل.'],
        ['RPC ACL scopes','Read only','قائمة ACL لا تمنح صلاحيات جديدة.'],
        ['SSH authorized keys','Hidden','لا تعرض المفاتيح الخاصة أو محتوياتها.'],
        ['Session timeout / revoke','Preview','لا يوجد تحكم إضافي غير تسجيل الخروج من الواجهة.'],
        ['Role based admin accounts','Preview','إضافة الأدوار تحتاج نموذج ACL وواجهات حسابات كاملة.']
      ],
      system: [
        ['Board / kernel / CPU','Live','BCM947189 وKernel 4.1.51 ومعلومات المعالج.'],
        ['Memory / load / uptime','Live','قراءة دورية خفيفة عند فتح الصفحة فقط.'],
        ['Hostname','Runtime action','تغيير اسم المضيف مؤقتاً في RAM.'],
        ['Timezone / NTP','Read only','قراءة فقط؛ لا تغيير للساعة حالياً.'],
        ['Logs / event tail','Bounded read','آخر 55 سطراً فقط؛ لا تفريغ كامل إلى الطرفية.'],
        ['Mounts / filesystem','Live read','df وmount بحدود إخراج.'],
        ['LED / GPIO','Read only','لا تحريك مخارج أو GPIO دون خريطة اللوحة.'],
        ['Watchdog / reboot','Blocked','لا زر reboot ولا تغيير watchdog في هذا الإصدار.']
      ],
      diagnostics: [
        ['ICMP ping','Runtime action','ثلاث حزم بحد أقصى ومهلة قصيرة.'],
        ['Route / neighbor diagnostics','Live read','المسارات وجدول الجيران.'],
        ['Wi-Fi association lists','Live read','قائمة المحطات على wl0 وwl1.'],
        ['Kernel log tail','Bounded read','آخر 55 سطراً فقط لتقليل الحمل.'],
        ['System log tail','Bounded read','آخر 55 سطراً فقط.'],
        ['Traceroute / DNS lookup','Conditional','حسب الأدوات المثبتة؛ لا تنفيذ أوامر من المستخدم.'],
        ['Peer-to-peer test','Manual hardware test','Ping بين عميلين فعليين مطلوب لإثبات التواصل.'],
        ['Runtime folder repair','Runtime action','إصلاح مجلدات مؤقتة فقط دون إعادة تشغيل الخدمات.']
      ],
      backup: [
        ['Create RAM backup','Runtime action','نسخة من ملفات الإعدادات المسموح بها داخل /tmp.'],
        ['SHA-256 verification','Live','حساب بصمة النسخة قبل اعتمادها.'],
        ['Restore preflight','Runtime action','فحص المحتوى وتوليد challenge قبل الاستعادة.'],
        ['Restore with rollback copy','Runtime action','استعادة إعدادات RAM بعد تأكيد الرمز؛ لا تستعيد rpcd أو /etc/config/network/eth0.'],
        ['Export / download','Runtime action','تنزيل عبر API محلي بعد التحقق من جلسة المدير؛ النسخ مؤقتة في RAM.'],
        ['Factory calibration','Protected','لا تدخل بيانات SROM/PA/NVRAM في النسخة القابلة للاستعادة.'],
        ['Firmware upgrade','Blocked','لا sysupgrade أو كتابة دائمة في RAM-only.'],
        ['Reboot persistence','Not persistent','التغييرات المؤقتة تضيع بعد إعادة التشغيل.']
      ],
      files: [
        ['Allowed paths','Live','/etc/config و/tmp و/var/log و/mnt وفق قائمة السماح.'],
        ['Directory listing','Runtime read','عرض أسماء الملفات والمجلدات المسموح بها.'],
        ['Text file preview','Runtime read','قراءة فقط مع حد حجم للملف.'],
        ['Secret redaction','Protected','حجب كلمات المرور والرموز والمفاتيح الحساسة.'],
        ['Edit configuration','Blocked','لا محرر عام للملفات أو أوامر shell.'],
        ['Delete / rename','Blocked','لا حذف أو إعادة تسمية من مدير الملفات.'],
        ['Upload / arbitrary execution','Blocked','لا تحميل ملفات تنفيذية أو تمرير أوامر عامة.'],
        ['Factory partitions','Protected','لا قراءة محتوى NAND أو MTD ولا كتابة إليه.']
      ],
      usb: [
        ['USB host controller','Unsupported','لم يظهر دعم CONFIG_USB في جرد Kernel 4.1.51.'],
        ['USB device enumeration','Read only','يعرض ما يظهر في sysfs فقط.'],
        ['Storage disks','Unsupported','لا إثبات لوجود مضيف USB عامل.'],
        ['Mount / unmount','Blocked','لن تظهر أزرار وهمية دون دعم host.'],
        ['Partition / GPT / MBR','Blocked','عمليات التقسيم غير متاحة.'],
        ['Filesystem format','Blocked','لا mkfs ولا تهيئة أقراص.'],
        ['Safe eject','Blocked','لا توجد أجهزة مثبتة للاختبار.'],
        ['USB modem / WAN','Preview','غير مدعوم في الصورة الحالية.']
      ],
      advanced: [
        ['UBUS objects','Live read','اكتشاف الكائنات والطرق المعلنة.'],
        ['UCI package inventory','Live read','أسماء الخيارات والأقسام دون قيم الأسرار.'],
        ['rpcd ACL inventory','Live read','عدد وملفات ACL ومجالات الصلاحية.'],
        ['Proc / sysfs capabilities','Live read','معلومات تشغيلية محدودة.'],
        ['Kernel module compatibility','Read only','الوحدات مرتبطة بنواة 4.1.51 حصراً.'],
        ['SROM / PA / calibration','Protected','لا تعديل ولا إعادة بناء لهذه البيانات.'],
        ['CFE / NAND / UBI','Protected','أوامر الكتابة والتحديث الدائم غير موجودة.'],
        ['Arbitrary shell / file.exec','Blocked','واجهات التنفيذ العامة غير مكشوفة للمتصفح.']
      ]
    };
    const more = {
      overview:[['فحص صحة الشبكة','Runtime action','فحص كل 60 ثانية للبوابة والإنترنت الخارجي وDNS مع سجل انتقالات وآخر خمسة أحداث.'],['خريطة الشبكة','Live topology','طوبولوجيا منطقية مباشرة لـeth0 وwl0 وwl1؛ لا تدعي اكتشاف منافذ Switch الفيزيائية.'],['عدادات حركة الواجهات','Live counters','RX/TX تراكمي وسرعة bytes/s تقريبية من عينتين.'],['مراقبة العملاء','Runtime','تُسجل الأجهزة الجديدة وتظهر عدادات IPv4 لكل عقد DHCP نشطة.']],
      wireless:[['جدولة Wi-Fi','Runtime action','أيام أسبوعية أو كل الأيام ووقت تشغيل/إيقاف في RAM؛ تتطلب ساعة صحيحة ولا تعبر منتصف الليل.'],['إعادة تشغيل الراديو','Runtime action','إعادة BSS لراديو واحد مع قراءة رجوع؛ اختبرها عبر Ethernet أو الراديو الآخر.'],['اختيار قناة وعرض قناة','Conditional runtime','قائمة غير DFS محدودة مع readback ومحاولة rollback؛ لم تختبر على FIX13 الحي.'],['RSSI ومعدل الربط','Conditional read','يعرض فقط إذا وفر wlctl قيمًا حقيقية موثوقة؛ لا نخمن القيم.'],['تحسين القناة تلقائيًا','Not implemented','لا توجد قراءة تداخل موثوقة ومسح آمن متحقق على هذا التعريف.']],
      internet:[['DNS أساسي واحتياطي','Runtime action','تطبيق server entries في dnsmasq مع اختبار وrollback؛ أو الرجوع إلى DNS الموروث من eth0.'],['اختبار MTU','Conditional runtime','يفحص منع التجزئة إن دعمت نسخة ping الخيار -M؛ لا يغيّر MTU.'],['سجل انقطاع الإنترنت','Runtime','مراقب كل 60 ثانية يسجل تغيّر gateway/external/DNS في RAM ويعرض آخر خمسة أحداث.'],['Dynamic DNS','Not implemented','لم تُضف إدارة حساب/مزود؛ تتطلب ddns-scripts ومزودًا معروفًا وتخزين أسرار آمنًا.'],['VPN / WireGuard','Not implemented','لا توجد ملفات kernel/userspace ومفاتيح متحقق منها ضمن صورة 4.1.51.']],
      devices:[['تسمية محلية للأجهزة','Runtime action','اسم عرض في RAM مرتبط بعنوان IP؛ لا يغيّر MAC عشوائي الهاتف.'],['حجز DHCP ثابت','Runtime action','ربط MAC/IP/hostname مع dnsmasq test وإعادة تشغيل الخدمة وrollback.'],['إيقاف/استئناف الإنترنت','Runtime action','حجب IPv4 نحو eth0 لعميل DHCP نشط فقط؛ لا يحجب IPv6 أو LAN المحلي أو ارتباط Wi-Fi.'],['استهلاك كل عميل','Runtime accounting','RX/TX IPv4، عينات كل 30 دقيقة حتى 30 يومًا RAM، مع اليوم/7 أيام/30 يومًا وحد تنبيه يومي/أسبوعي/30 يومًا؛ التنبيه لا يوقف الاتصال.'],['سجل الأجهزة الجديدة','Runtime event','يرصد ظهور MAC/IP جديد في leases؛ MAC العشوائي قد يغيّر هوية الجهاز.'],['الرقابة الأبوية','Unchanged by request','لا جداول أو ملفات شخصية في هذه الجولة؛ الموجود إيقاف/استئناف فوري فقط.'],['حد سرعة الجهاز','Deferred hardware','يتطلب tc/qdisc/kernel متوافقًا ويقع ضمن مرحلة QoS المؤجلة.']],
      network:[['MTU لكل واجهة','Read only','قراءة فقط؛ لا تعديل MTU أو مسار eth0 في هذا الإصدار.'],['مخطط المنافذ الفيزيائية','Not implemented','المخطط الحالي منطقي؛ لا توجد خريطة Switch موثقة.'],['تراجع تغيير الشبكة','Scoped rollback','عمليات DHCP/DNS/hostname المدعومة لها rollback محلي؛ تغيير عنوان الإدارة والمسارات محجوب.']],
      bridge:[['رسم طوبولوجيا Layer 2','Live read','يعرض الجسر والأعضاء الفعليين؛ eth0 خارج br-mesh.'],['عزل شبكة الضيوف','Not implemented','لا تُنشأ شبكة ثالثة ولا تُفرض سياسة عزل افتراضية.'],['كتابة VLAN / Switch','Deferred hardware','مؤجلة حتى خريطة منافذ موثقة ومسار رجوع.']],
      dhcp:[['حجز IP ثابت','Runtime action','MAC/IP/hostname مع dnsmasq validation وrollback في RAM.'],['DNS أساسي واحتياطي','Runtime action','إضافة خادمين مختلفين أو reset إلى DNS Ethernet مع اختبار config.'],['نطاق DHCP ومدة العقد','Runtime action','تعديل محدود 100–180 و1–72 ساعة مع اختبار dnsmasq والتراجع.'],['أسماء DNS محلية','Runtime action','host-record في dnsmasq لعنوان داخل شبكات Wi-Fi النشطة وخارج نطاق DHCP، مع اختبار الخدمة وتراجع؛ السجلات ليست معزولة لكل subnet.'],['سجل أخطاء DHCP','Conditional read','يقرأ سجل dnsmasq المحدود؛ لا يعدّ كل طلبات DISCOVER الفاشلة تاريخيًا.'],['سجل استعلامات DNS','Runtime optional','يُفعّل يدويًا، يسجل أسماء النطاقات في RAM ويُقص إلى 256KiB؛ لا يُضمّن في حزمة الدعم.'],['DNSSEC','Conditional runtime','يُفعّل فقط إذا أعلنت dnsmasq دعم DNSSEC ووجد trust anchor صحيح؛ وإلا يرفض الإجراء.']],
      routing:[['مسارات ثابتة عبر Wi-Fi','Runtime action','CIDR غير افتراضي عبر بوابة Wi-Fi نشطة فقط، ملكية /tmp وmetric 250؛ eth0/default لا يتغيران.'],['مراقبة بوابة الإنترنت','Runtime','مراقب حي للبوابة والإنترنت الخارجي دون تغيير route table.'],['IPv6 policy routing','Read only','لا كتابة لمسارات IPv6 في هذا الإصدار.']],
      qos:[['عدادات كل عميل','Runtime accounting','عدادات IPv4 مستقلة ضمن traffic-admin وليست shaping أو حد سرعة.'],['تحديد سرعة لكل جهاز','Deferred hardware','يحتاج tc وqdisc ووحدات kernel مطابقة واختبار رجوع.'],['Fair Queue / CAKE / HTB','Deferred hardware','لا تُفعّل قبل التحقق من الأدوات والنواة والتعريف.'],['أولوية الألعاب والمكالمات','Deferred software/kernel','لم تُنشأ قواعد تصنيف/DSCP؛ تتطلب tc/qdisc ودعم kernel وسياسة تصنيف واختبار تراجع.']],
      security:[['فحص أمان الراوتر','Runtime action','قراءة حالة كلمة مرور root الافتراضية ومستمعي الويب وNAT والقواعد دون كشف الأسرار.'],['Port Forwarding','Conditional runtime','TCP/UDP DNAT مشروط باختبار DNAT وعقد DHCP نشط؛ قواعد مملوكة وقراءة رجوع وحذف. لم يختبر حيًا وقد يمنعه Double NAT.'],['UPnP','Not implemented','لا إدارة UPnP؛ يبقى غير مفعّل افتراضيًا.'],['أحداث accept/drop','Read only existing logs','يعرض فقط الأسطر الموجودة مسبقًا في سجلات النظام؛ لا يضيف قواعد kernel logging. إنشاء سياسات تسجيل نشطة مؤجل.'],['حماية إدارة WAN','Partial / needs test','API يتطلب جلسة مصادقة وطلبات من نفس المصدر؛ HTTP لا يشفّر كلمات المرور، وتقييد المستمع يحتاج خريطة WAN/eth0 مؤكدة.']],
      services:[['مراقبة الإنترنت','Runtime','خدمة مراقبة 60 ثانية تسجل تغيّر الحالة وتراقب العملاء الجدد.'],['جدولة Wi-Fi','Runtime action','جدولة لكل راديو عبر مراقب Be Mesh عند صحة الساعة.'],['NTP sync','Conditional runtime','مزامنة لمرة واحدة إذا توفرت ntpd وtimeout؛ تغيير المنطقة الزمنية مؤجل.'],['DDNS','Not implemented','لا عميل DDNS أو مزود مُثبت ومختبر.'],['إعادة تشغيل الخدمات','Not implemented','لا أزرار عامة قد تقطع جلسة الإدارة.']],
      users:[['تسجيل الدخول الإجباري','Runtime gate','تُخفى لوحة الإدارة والبيانات حتى نجاح المصادقة.'],['تغيير كلمة مرور root','Runtime action','الحالية والجديدة والتأكيد، تحقق دخول جديد وrollback عند الفشل.'],['إدارة الجلسة','Runtime','جلسة محدودة المهلة وخروج؛ لا إدارة أدوار متعددة.'],['الأدوار وACL الإضافية','Not implemented','root هو المدير الوحيد؛ إضافة أدوار تحتاج ACL مُختبرًا.']],
      system:[['درجة الحرارة','Conditional read','تظهر فقط إذا وُجد thermal sensor فعلي.'],['المنطقة الزمنية وNTP','Read only','حالة الساعة/المزامنة؛ لا تغيير في هذه الجولة.'],['مراقبة الموارد','Live read','CPU load وRAM وuptime وmounts بقراءات قصيرة.'],['اسم الراوتر','Runtime action','تغيير hostname في RAM فقط مع readback وrollback.']],
      diagnostics:[['Ping البوابة والإنترنت','Runtime action','فحص صحة شامل للبوابة و1.1.1.1 وDNS والخدمات والراديوين.'],['DNS Lookup','Conditional runtime','استعلام DNS من resolver الحالي دون تغييره.'],['Traceroute','Conditional runtime','traceroute أو tracepath إذا كانت الأداة موجودة.'],['MTU path discovery','Conditional runtime','اختبار DF عند دعم ping -M؛ لا يعدل MTU.'],['تقرير الدعم','Runtime export','إنشاء وتنزيل حزمة محدودة ومصفاة في RAM؛ تستبعد كلمات المرور والمفاتيح وإعدادات network/rpcd وسجل DNS.']],
      backup:[['Checksum للنسخ','Runtime','SHA-256 قبل وبعد الاستعادة.'],['تشفير النسخة','Not implemented','لا إدارة مفاتيح/تشفير؛ لا نضع المفتاح بجانب الأرشيف.'],['مقارنة محتوى نسختين','Runtime','diff محدود لمحتوى ملفات الإعدادات بعد تنقيح الأسطر الحساسة؛ يستثني network/rpcd وملفات الأسرار.'],['تراجع الاستعادة','Runtime rollback','نسخة رجوع تُنشأ قبل الاستعادة، وتُستثنى network/rpcd/shadow.'],['تراجع عام للإعدادات','Partial','تراجع محلي لبعض العمليات فقط، لا محرك معاملات شامل لكل الإعدادات.']],
      files:[['بحث في مسارات مسموحة','Runtime read','بحث أسماء الملفات وأسطر محدودة مع إخفاء الأسرار وحد 256KiB للقراءة.'],['مقارنة محتوى الإعداد','Runtime via backups','تُقارن محتويات الملفات بين نسختين من قسم النسخ؛ الأسطر الحساسة تستبدل بـREDACTED.'],['سجلات محدودة','Bounded read','آخر 55 سطرًا لتجنب حمل serial/watchdog.']],
      usb:[['اكتشاف USB Host','Unsupported','لم يظهر CONFIG_USB/USB Host في kernel المفحوص.'],['التهيئة والتقسيم','Deferred hardware','لا كتابة أقراص؛ ينتظر توفر USB Host وإثبات الجهاز.']],
      advanced:[['API sessions','Runtime gate','لا واجهة /ubus عامة؛ CGI محلي محدود ومصادق مع رفض الطلبات من مصادر أخرى.'],['VPN / WireGuard','Not implemented','ينتظر إثبات حزم kernel/userspace ومخزن مفاتيح آمن.'],['أتمتة آمنة','Partial runtime','مراقب صحة الشبكة وجدولة Wi-Fi؛ لا محرر وظائف/cron عام.'],['الحفظ الدائم إلى Flash','Prohibited','غير موجود؛ RAM-only.']]
    };
    const items = (rows[page] || []).concat(more[page] || []);
    if (!items) return '';
    const stateLabel = (value) => {
      const labels = {
        'Live': ar?'قراءة مباشرة':'Live read',
        'Live read': ar?'قراءة مباشرة':'Live read',
        'Runtime': ar?'خدمة تشغيل':'Runtime service',
        'Runtime action': ar?'إجراء فعلي في RAM':'RAM runtime action',
        'Read only': ar?'قراءة فقط':'Read only',
        'Conditional read': ar?'قراءة مشروطة':'Conditional read',
        'Conditional': ar?'حسب توفر الأداة':'Conditional',
        'Needs test': ar?'يحتاج اختباراً':'Needs test',
        'Live / needs test': ar?'قراءة مباشرة / يحتاج اختباراً':'Live / needs test',
        'Manual hardware test': ar?'اختبار عتادي يدوي':'Manual hardware test',
        'Blocked': ar?'محجوب حالياً':'Blocked for now',
        'Not implemented': ar?'غير منفّذ':'Not implemented',
        'Unsupported': ar?'غير مدعوم':'Unsupported',
        'Preview': ar?'معاينة / غير مطبّق':'Preview only',
        'Read only / unsupported': ar?'قراءة فقط / غير مدعوم':'Read only / unsupported',
        'Live read / needs test': ar?'قراءة مباشرة / يحتاج اختباراً':'Live read / needs test',
        'Live read only': ar?'قراءة مباشرة فقط':'Live read only',
        'Bounded read': ar?'قراءة محدودة':'Bounded read',
        'Available in page': ar?'متاح في الصفحة':'Available in page',
        'Protected': ar?'محمي':'Protected',
        'Planned': ar?'مخطط':'Planned', 'Future / blocked': ar?'مرحلة لاحقة / محجوب':'Future / blocked', 'Runtime guard': ar?'حماية تشغيلية':'Runtime guard', 'Runtime gate': ar?'بوابة إلزامية':'Runtime gate', 'Live topology': ar?'طوبولوجيا مباشرة':'Live topology', 'Live counters': ar?'عدادات مباشرة':'Live counters', 'Runtime design': ar?'تصميم تشغيل مؤقت':'Runtime design', 'Read only / default off': ar?'قراءة فقط / معطل افتراضيًا':'Read only / default off'
      };
      return labels[value] || value;
    };
    return `<section class="panel col-12 setting-matrix"><div class="panel-head"><h2>${ar?'تفاصيل الإعدادات والوظائف الفرعية':'Detailed settings and sub-functions'}</h2><span class="badge">${items.length} ${ar?'وظائف':'items'}</span></div><div class="config-grid">${items.map((item,i)=>`<article class="config-item"><span>${esc(item[0])}</span><b>${esc(stateLabel(item[1]))}</b><small>${esc(ar?item[2]:item[2])}</small><small class="feature-state">${ar?'المصدر:':'Source:'} ${esc(page)} · ${String(i+1).padStart(2,'0')}</small></article>`).join('')}</div><p class="muted">${ar?'كل بند موسوم بحسب ما يستطيع هذا الجهاز إثباته في الصورة الحالية. البنود المحجوبة ليست أزراراً شكلية؛ تُفتح بعد توفير مسار تطبيق وقراءة وتراجع واختبار عتادي.':'Each item is labelled by what the current image can actually prove. Blocked items are not fake buttons; they require a validated apply/readback/rollback path and hardware testing.'}</p></section>`;
  }

  const pageGroups={overview:'overview',wireless:'connectivity',internet:'connectivity',devices:'local',network:'local',bridge:'local',dhcp:'local',routing:'policy',qos:'policy',security:'policy',services:'administration',users:'administration',system:'administration',diagnostics:'administration',backup:'tools',files:'tools',usb:'tools',advanced:'tools'};
  function updateNavigation() {
    if(!state.navGroup) state.navGroup=pageGroups[state.page]||'overview';
    $$('.nav-group-button').forEach(b=>b.classList.toggle('active',b.dataset.navGroup===state.navGroup));
    $$('.subnav').forEach(n=>{n.hidden=n.dataset.subnav!==state.navGroup;});
    $$('.nav-link').forEach(b=>b.classList.toggle('selected',b.dataset.page===state.page));
  }
  function maskInternalLabels(root) {
    if(state.page==='diagnostics') return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    const nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode);
    for(const node of nodes){
      if(node.parentElement?.closest('pre,code,script,style,.diagnostic-details')) continue;
      node.textContent=node.textContent
        .replace(/\bbr-mesh\b/g,'الشبكة الموحدة')
        .replace(/\bwl0\b/g,'شبكة 5 GHz')
        .replace(/\bwl1\b/g,'شبكة 2.4 GHz')
        .replace(/\beth0\b/g,'الاتصال السلكي')
        .replace(/\beth1\b/g,'منفذ الشبكة الإضافي')
        .replace(/\bbr-mesh\b/g,'الشبكة الموحدة');
    }
  }
  function applyTheme(theme, persist=true) {
    const allowed=['aurora','ocean','forest'];
    state.theme=allowed.includes(theme)?theme:'aurora';
    document.documentElement.dataset.theme=state.theme;
    const select=$('#theme-selector'); if(select) select.value=state.theme;
    if(persist){try{localStorage.setItem('be-mesh-theme',state.theme);}catch(_) {}}
  }
  function organize(root){
    const ar=state.lang==='ar';
    const tech=/UCI status|Netfilter API|Diagnostics API|backend status|LuCI|LuC/i;
    const blocks=[...root.children].slice(1).flatMap(c=>c.matches('.grid,.wifi-layout')?[...c.children]:[c]);
    const title=e=>e.querySelector('h2,h3')?.textContent.trim()||'';
    const extra=blocks.filter(e=>e.matches('.diagnostic-details,.inline-note')||tech.test(title(e)));
    const main=blocks.filter(e=>!extra.includes(e)&&e.matches('.panel')&&title(e));
    if(!['overview','wireless'].includes(state.page)&&main.length>=3){
      const bar=document.createElement('div'); bar.className='tabs';
      const box=document.createElement('div');
      state.tabs=state.tabs||{};
      const show=i=>{state.tabs[state.page]=i;main.forEach((p,n)=>p.hidden=n!==i);[...bar.children].forEach((b,n)=>b.classList.toggle('on',n===i));};
      main[0].before(bar,box);
      main.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.textContent=title(p);b.onclick=()=>show(i);bar.append(b);box.append(p);});
      show(Math.min(state.tabs[state.page]||0,main.length-1));
    }
    if(extra.length){
      const d=document.createElement('details'); d.className='tech';
      d.innerHTML=`<summary>${ar?'معلومات تقنية للمختصين':'Technical details'}</summary>`;
      d.append(...extra); root.append(d);
    }
    root.querySelectorAll('.grid:empty').forEach(e=>e.remove());
  }
  function tidyWifi(root){
    const ar=state.lang==='ar', panel=root.querySelector('.mode-panel'); if(!panel)return;
    const box=document.createElement('div'); box.className='names';
    const row=(field,label,btn)=>{
      const input=field.querySelector('input'); field.querySelector('label').textContent=label;
      if(btn){btn.textContent=ar?'حفظ':'Save';field.className='field ssid-row';input.addEventListener('input',()=>field.classList.toggle('dirty',input.value!==input.defaultValue));}
      box.append(field);
    };
    root.querySelectorAll('.band-settings-card').forEach(card=>{
      const field=card.querySelector('.band-ssid-field'); if(!field)return;
      const name=document.createElement('div'); name.innerHTML=`<small>${ar?'اسم الشبكة':'Network name'}</small><b></b>`;
      name.querySelector('b').textContent=field.querySelector('input').value;
      card.querySelector('.band-quick-facts').prepend(name);
      row(field,card.querySelector('h2').textContent,field.querySelector('button'));
      const restart=card.querySelector('[data-action="wifi-restart"]');
      if(restart){restart.textContent=ar?'إعادة تشغيل النطاق':'Restart band';const old=restart.parentElement;card.querySelector('.band-control-grid').append(restart);old.remove();}
    });
    const both=panel.querySelector('.mode-name-field');
    if(both){const save=both.querySelector('[data-action="ssid-both"]'); if(save)row(both,ar?'اسم الشبكة':'Network name',save); else both.hidden=true;}
    panel.append(box);
  }
  function oneUnified(root){
    const panel=root.querySelector('.unified-radio-summary'); if(!panel)return;
    const ar=state.lang==='ar', grid=panel.querySelector('.radio-grid');
    const [a,b]=[...grid.children].map(c=>[...c.children].map(r=>[r.querySelector('small').textContent,r.querySelector('b').textContent]));
    const table=document.createElement('table');
    const add=(cells,tag)=>{const tr=table.insertRow();cells.forEach(v=>{const c=document.createElement(tag);c.textContent=v;tr.append(c);});};
    add(['',a[0][0],b[0][0]],'th');
    add([ar?'الحالة':'Status',a[0][1],b[0][1]],'td'); add([a[1][0],a[1][1],b[1][1]],'td'); add([a[2][0],a[2][1],b[2][1]],'td');
    grid.replaceWith(table);
    panel.insertAdjacentHTML('beforeend',`<div class="band-security-row"><div><b>${ar?'كلمة مرور Wi-Fi':'Wi-Fi password'}</b><small>${ar?'تغيير كلمة المرور يحتاج إثبات WPA2 من التعريف':'Password changes require verified WPA2 support'}</small></div><button class="btn" type="button" id="unified-password" disabled>${ar?'غير متاح حالياً':'Unavailable'}</button></div>`);
  }
  function render() {
    const content=$('#page-content'); if(!content)return;
    const renderers={overview:renderOverview,wireless:renderWireless,internet:renderInternet,devices:renderDevices,network:renderNetwork,security:renderSecurity,system:renderSystem,diagnostics:renderDiagnostics,backup:renderBackup,files:renderFiles,usb:renderUsb,advanced:renderAdvanced};
    const pageHtml=(renderers[state.page]||(()=>renderModule(state.page)) )();
    const hiddenMatrix=state.page==='diagnostics'?`<details class="diagnostic-details"><summary>${state.lang==='ar'?'تفاصيل النظام والوظائف الداخلية':'Technical system and feature details'}</summary>${renderSettingMatrix(state.page)}</details>`:'';
    content.innerHTML=pageHtml+hiddenMatrix;
    const title=$('#page-title'); if(title)title.textContent=t('title')[state.page];
    $$('[data-i18n]').forEach(node=>{const key=node.dataset.i18n;if(dict[state.lang][key])node.textContent=t(key);});
    document.documentElement.lang=state.lang;document.documentElement.dir=state.lang==='ar'?'rtl':'ltr';
    updateNavigation();
    maskInternalLabels(content);
    organize(content);
    oneUnified(content);
    if(state.page==='wireless')tidyWifi(content);
    if(state.page==='wireless'){const g=content.querySelector('.band-settings-grid,.unified-radio-summary'),u=content.querySelector('.uplink-panel');if(g&&u)g.after(u);}
  }
  function navigate(page) { if(!pages.includes(page))return; state.page=page; state.navGroup=pageGroups[page]||'overview'; render(); if(state.token){setBusy(true);loadPageData(page).then(()=>render()).finally(()=>setBusy(false));} }
  async function action(fn) { if(!state.token){toast(t('needLogin'),true);$('#login-modal').hidden=false;return;} try{setBusy(true);await fn();await refreshData();}catch(e){toast(`${t('error')}: ${e.message}`,true);}finally{setBusy(false);} }

  document.addEventListener('click', async (ev) => {
    const group=ev.target.closest('[data-nav-group]');
    if(group){ const next=group.dataset.navGroup; if(next==='overview'){navigate('overview');} else {navigate($(`[data-subnav="${next}"] .nav-link`).dataset.page);} return; }
    const nav=ev.target.closest('[data-page]');
    if(nav && nav.closest('.subnav-row')) { navigate(nav.dataset.page); return; }
    const btn=ev.target.closest('[data-action]'); if(!btn)return;
    const act=btn.dataset.action;
    if(act==='open-login'){ $('#login-modal').hidden=false;return; }
    if(act==='refresh'){ await refreshData();toast(t('refreshOk'));return; }
    if(act==='security-refresh'){ await loadControl('security'); render(); toast(state.lang==='ar'?'تم تحديث فحص الأمان':'Security posture refreshed'); return; }
    if(act==='health-check'){ await action(async()=>{const r=await fileExec('/usr/libexec/ero1-control-admin',['health-check'],true);state.lastPing=r.details||JSON.stringify(r.facts||[]);toast(r.message||t('success'));});return; }
    if(act==='client-label'){
      const ip=btn.dataset.ip||'', safeIp=ip.replace(/\./g,'-'), label=document.getElementById(`label-${safeIp}`)?.value||'';
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-dhcp-admin',['label',ip,label],true);toast(r.message||t('success'));});return;
    }
    if(act==='client-reserve'){
      const ip=btn.dataset.ip||'', mac=btn.dataset.mac||'', current=btn.dataset.host||'device';
      const hostname=prompt(state.lang==='ar'?'اسم المضيف لحجز DHCP لهذا الجهاز:':'Hostname for this DHCP reservation:',current);
      if(hostname===null)return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-dhcp-admin',['reserve',mac,ip,hostname],true);toast(r.message||t('success'));});return;
    }
    if(act==='dhcp-server-toggle'){
      const scope=btn.dataset.scope||'', next=btn.dataset.next||'';
      const scopeName=scope==='wl0'?'5 GHz':scope==='wl1'?'2.4 GHz':(state.lang==='ar'?'الشبكة الموحدة':'Unified network');
      const warning=next==='off'?(state.lang==='ar'?`سيتم إيقاف توزيع عناوين DHCP الجديدة على ${scopeName}. قد لا تحصل الأجهزة الجديدة أو التي تجدد عقدها على عنوان IP. سيظل بث Wi-Fi وDNS يعملان. هل تريد المتابعة؟`:`Stop new DHCP leases on ${scopeName}. New clients or clients renewing a lease may not obtain an IP. Wi-Fi and DNS remain active. Continue?`):(state.lang==='ar'?`سيتم تشغيل DHCP على ${scopeName} بعد اختبار إعداد dnsmasq. متابعة؟`:`Enable DHCP on ${scopeName} after dnsmasq validation?`);
      if(!confirm(warning))return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-dhcp-admin',['set-server',scope,next],true);toast(r.message||t('success'));});return;
    }
    if(act==='dhcp-save'){
      const scope=btn.dataset.scope||'';
      const start=$(`#dhcp-start-${scope}`)?.value||'100', end=$(`#dhcp-end-${scope}`)?.value||'180', hours=$(`#dhcp-hours-${scope}`)?.value||'12';
      if(!scope){toast(state.lang==='ar'?'تعذر تحديد شبكة DHCP.':'DHCP network was not identified.',true);return;}
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-dhcp-admin',['set-pool',scope,start,end,hours],true);toast(r.message||t('success'));});return;
    }
    if(act==='dns-save'){
      const primary=$('#dns-primary')?.value.trim()||'', secondary=$('#dns-secondary')?.value.trim()||'';
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-dhcp-admin',['set-dns',primary,secondary],true);toast(r.message||t('success'));});return;
    }
    if(act==='dns-reset'){
      if(!confirm(state.lang==='ar'?'إعادة استخدام DNS الذي يوفره اتصال Ethernet؟':'Return to DNS supplied by Ethernet?'))return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-dhcp-admin',['reset-dns'],true);toast(r.message||t('success'));});return;
    }
    if(act==='dns-lookup-test'||act==='traceroute-test'||act==='mtu-test'){
      const host=$('#diagnostic-target')?.value.trim()||'openwrt.org';
      const args=act==='mtu-test'?['mtu-probe']:[act==='dns-lookup-test'?'dns-lookup':'traceroute',host];
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-control-admin',args,true);state.lastPing=(r.message||'')+'\n'+(r.details||'');toast(r.message||t('success'),false);render();});return;
    }
    if(act==='client-pause'||act==='client-resume'){
      const ip=btn.dataset.ip||'';
      const msg=act==='client-pause'?(state.lang==='ar'?`سيتم إيقاف الإنترنت مؤقتاً للجهاز ${ip} فقط. هل تتابع؟`:`Pause Internet for ${ip} only?`):(state.lang==='ar'?`إعادة الإنترنت للجهاز ${ip}؟`:`Resume Internet for ${ip}?`);
      if(!confirm(msg))return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-control-admin',[act,ip],true);toast(r.message||r.details||t('success'));});return;
    }
    if(act==='password-change'){
      const current=$('#password-current')?.value||'', next=$('#password-new')?.value||'', confirmNew=$('#password-confirm')?.value||'';
      if(!current||next.length<8||next.length>64||next!==confirmNew){toast(state.lang==='ar'?'تحقق من كلمة المرور الحالية، وطول الجديدة (8–64)، والتأكيد.':'Check current password, new password length (8–64) and confirmation.',true);return;}
      try{setBusy(true);const resp=await fetch('/cgi-bin/be-mesh-auth',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'change-password',token:state.token,current_password:current,new_password:next,confirm_password:confirmNew})});const result=await resp.json();if(resp.status===401){lockSession();throw new Error(t('needLogin'));}if(!resp.ok||!result.ok)throw new Error(result.message||'Password change failed');$('#password-current').value='';$('#password-new').value='';$('#password-confirm').value='';toast(result.message||t('success'));}catch(e){toast(e.message,true);}finally{setBusy(false);}return;
    }
    if(act==='quota-set'){
      const ip=btn.dataset.ip||''; const mb=prompt(state.lang==='ar'?`حد التنبيه بالميغابايت للجهاز ${ip} (1–2048):`:`Quota alert in MB for ${ip} (1–2048):`,'1024');
      if(mb===null)return; const period=prompt(state.lang==='ar'?'الفترة: day أو week أو month (شهر متحرك 30 يومًا)':'Period: day, week or month (rolling 30 days)','month');
      if(period===null)return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-traffic-admin',['quota-set',ip,mb.trim(),period.trim()],true);toast(r.message||t('success'));});return;
    }
    if(act==='quota-clear'){
      const ip=btn.dataset.ip||''; if(!confirm(state.lang==='ar'?`إزالة حد التنبيه للجهاز ${ip}؟`:`Clear quota alert for ${ip}?`))return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-traffic-admin',['quota-clear',ip],true);toast(r.message||t('success'));});return;
    }
    if(act==='dns-query-log-on'||act==='dns-query-log-off'||act==='dnssec-on'||act==='dnssec-off'){
      const command=act.startsWith('dns-query')?'set-query-log':'set-dnssec'; const value=act.endsWith('-on')?'on':'off';
      if(command==='set-query-log'&&value==='on'&&!confirm(state.lang==='ar'?'سيتم تسجيل أسماء النطاقات التي تطلبها الأجهزة. التسجيل اختياري ومحفوظ مؤقتًا في RAM. هل تتابع؟':'This records domain names queried by clients. It is opt-in and stored temporarily in RAM. Continue?'))return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-dhcp-admin',[command,value],true);toast(r.message||t('success'));});return;
    }
    if(act==='dns-host-save'){
      const name=$('#dns-host-name')?.value.trim()||'', ip=$('#dns-host-ip')?.value.trim()||'';
      if(!name||!ip){toast(state.lang==='ar'?'أدخل اسمًا وعنوان IP.':'Enter a host name and IP.',true);return;}
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-dhcp-admin',['set-host-record',name,ip],true);toast(r.message||t('success'));});return;
    }
    if(act==='dns-host-remove'){
      const name=$('#dns-host-name')?.value.trim()||''; if(!name){toast(state.lang==='ar'?'أدخل الاسم المراد حذفه.':'Enter a host name to remove.',true);return;}
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-dhcp-admin',['remove-host-record',name],true);toast(r.message||t('success'));});return;
    }
    if(act==='route-add'){
      const cidr=$('#route-cidr')?.value.trim()||'', gw=$('#route-gateway')?.value.trim()||'';
      if(!cidr||!gw){toast(state.lang==='ar'?'أدخل CIDR والبوابة.':'Enter destination CIDR and gateway.',true);return;}
      if(!confirm(state.lang==='ar'?'سيضاف مسار غير افتراضي عبر Wi-Fi في RAM. لن يتغير eth0 أو المسار الافتراضي. متابعة؟':'Add a non-default Wi-Fi-side RAM route? eth0 and the default route remain untouched. Continue?'))return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-route-admin',['add',cidr,gw],true);toast(r.message||t('success'));await loadApp('staticRoutes','/usr/libexec/ero1-route-admin',['status']);});return;
    }
    if(act==='route-remove'){
      const cidr=prompt(state.lang==='ar'?'أدخل CIDR المسجل لدى Be Mesh لإزالته:':'Enter the Be Mesh-owned CIDR to remove:','10.20.0.0/16'); if(cidr===null)return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-route-admin',['remove',cidr.trim()],true);toast(r.message||t('success'));await loadApp('staticRoutes','/usr/libexec/ero1-route-admin',['status']);});return;
    }
    if(act==='ntp-sync'){
      const host=$('#ntp-server')?.value.trim()||'pool.ntp.org';
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-control-admin',['ntp-sync',host],true);toast(r.message||t('success'));});return;
    }
    if(act==='support-create'){
      try{
        setBusy(true); const r=await fileExec('/usr/libexec/ero1-support-bundle',['create'],true); const name=r.name||'';
        const response=await fetch('/cgi-bin/be-mesh-api',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'download-support',token:state.token,name})});
        if(response.status===401){lockSession();throw new Error(t('needLogin'));}
        if(!response.ok)throw new Error('Support bundle download failed');
        const blob=await response.blob(), url=URL.createObjectURL(blob), a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);toast(state.lang==='ar'?'تم إنشاء حزمة الدعم وبدء تنزيلها':'Support bundle created and download started');
      }catch(e){toast(e.message,true);}finally{setBusy(false);}return;
    }
    if(act==='port-forward-add'||act==='port-forward-remove'){
      const proto=$('#pf-proto')?.value||'tcp', ext=$('#pf-ext')?.value||'', ip=$('#pf-ip')?.value.trim()||'', internal=$('#pf-int')?.value||'';
      const cmd=act==='port-forward-add'?'add':'remove';
      if(!confirm(state.lang==='ar'?'هذا الإجراء يفتح منفذاً وارداً على واجهة Ethernet إلى جهاز محدد. لا تفعله إلا لخدمة تعرفها وتثق بها. متابعة؟':'This opens an inbound Ethernet port to a specific client. Only do this for a service you trust. Continue?'))return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-firewall-admin',[cmd,proto,ext,ip,internal],true);toast(r.message||t('success'));});return;
    }
    if(act==='restore-cancel'){state.restore=null;render();return;}
    if(act==='wifi-channel'){
      const iface=btn.dataset.iface, spec=$(`#channel-${iface}`)?.value||'';
      if(!spec){toast(state.lang==='ar'?'اختر قناة وعرض نطاق أولاً.':'Choose a channel and width first.',true);return;}
      if(!confirm(state.lang==='ar'?'قد ينقطع اتصال العملاء مؤقتاً عند تغيير القناة. تابع؟':'Clients may briefly disconnect when changing channel. Continue?'))return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-wifi-admin',['channel',iface,spec],true);toast(r.message||t('success'));});return;
    }
    if(act==='wifi-restart'){
      const iface=btn.dataset.iface;
      if(!confirm(state.lang==='ar'?`سيتم إيقاف بث ${iface} مؤقتاً ثم تشغيله. تأكد من وجود Ethernet أو نطاق آخر للإدارة. متابعة؟`:`${iface} will briefly stop broadcasting and restart. Ensure Ethernet or the other radio remains available. Continue?`))return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-wifi-admin',['restart',iface],true);toast(r.message||t('success'));});return;
    }
    if(act==='wifi-schedule-save'){
      const iface=btn.dataset.iface||'wl0', days=$(`#schedule-days-${iface}`)?.value.trim()||'*', on=$(`#schedule-on-${iface}`)?.value||'', off=$(`#schedule-off-${iface}`)?.value||'';
      if(!confirm(state.lang==='ar'?'سيتم تشغيل الراديو يومياً بين الوقتين المحددين. لا تُنفذ الجدولة دون ساعة صحيحة. تابع؟':'This radio will be enabled daily only in the selected time window. The schedule is inactive without a valid clock. Continue?'))return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-wifi-schedule-admin',['set',iface,days,on,off],true);toast(r.message||t('success'));});return;
    }
    if(act==='wifi-schedule-clear'){
      const iface=btn.dataset.iface||'wl0';
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-wifi-schedule-admin',['clear',iface],true);toast(r.message||t('success'));});return;
    }
    if(act==='wifi-scan'){
      const iface=$('#wifi-scan-band')?.value||'wl0';
      if(!confirm(state.lang==='ar'?'سيبدأ الراوتر بحثاً قصيراً عن الشبكات على النطاق المحدد. قد يحدث توقف لحظي في البث لبعض الأجهزة. لن يتم تفعيل وضع STA أو تغيير اسم الشبكة. متابعة؟':'Run a short scan on the selected band. Some clients may briefly pause. This does not enable STA or change your SSID. Continue?'))return;
      await action(async()=>{try{const r=await fileExec('/usr/libexec/ero1-wifi-admin',['scan',iface],true);state.apps.wifiScan=r;toast(r.message||t('success'));}catch(e){state.apps.wifiScan={message:e.message,details:e.message};toast(e.message,true);}render();});return;
    }
    if(act==='ssid'){
      const iface=btn.dataset.iface, input=$(`#ssid-${iface}`), value=input?.value.trim();
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-wifi-admin',['ssid',iface,value],true);toast(r.message||t('success'));});return;
    }
    if(act==='peer-open'){
      if(!confirm(state.lang==='ar'?'سيُعاد طلب ap_isolate=0 على الراديوين العاملين دون إعادة تشغيلهما. إذا رفض التعريف ذلك ستبقى النتيجة تحذيراً. هل تتابع؟':'Retry ap_isolate=0 on both active radios without restarting them. If the driver rejects it, the result remains a warning. Continue?'))return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-wifi-admin',['peer-open'],true);toast(r.message||t('success'));});return;
    }
    if(act==='set-hostname'){
      const value=$('#hostname-value')?.value.trim()||'';
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-control-admin',['set-hostname',value],true);toast(r.message||t('success'));});return;
    }
    if(act==='ping-test'){
      const value=$('#ping-target')?.value.trim()||'';
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-control-admin',['ping',value],true);state.lastPing=(r.message||'')+'\n'+(r.details||'');toast(r.message||t('success'),false);});return;
    }
    if(act==='ssid-both'){
      const value=$('#ssid-both')?.value.trim();
      if(!value){toast(t('ssid'),true);return;}
      if(!confirm(t('ssidReconnect')))return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-wifi-admin',['ssid-both',value],true);toast(r.message||t('success'));});return;
    }
    if(act==='wifi-mode'){
      const mode=btn.dataset.mode;
      const value=$('#ssid-both')?.value.trim()||'BeMesh-XKQF';
      const prompt=mode==='unified'?(state.lang==='ar'?'سيتم نقل wl0 وwl1 إلى جسر Wi-Fi داخلي واحد، وتصبح الشبكتان شبكة IP واحدة. لن يتم ضم eth0. قد تنقطع جلسة الإدارة عبر Wi-Fi. هل تتابع؟':'This moves wl0 and wl1 into one internal Wi-Fi bridge and one IP network. eth0 is never bridged. Wi-Fi management may reconnect. Continue?'):(state.lang==='ar'?'سيتم إلغاء الجسر وإرجاع الاسمين والشبكتين المنفصلتين المحفوظتين. هل تتابع؟':'This removes the Wi-Fi bridge and restores the saved separate SSIDs and DHCP subnets. Continue?');
      if(!confirm(prompt))return;
      await action(async()=>{const args=mode==='unified'?['mode','unified',value]:['mode','split'];const r=await fileExec('/usr/libexec/ero1-wifi-admin',args,true);toast(r.message||t('success'));});return;
    }
    if(act==='repair-runtime'){
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-runtime-admin',['repair-runtime'],true);toast(r.message||t('success'));});return;
    }
    if(act==='backup-download'){
      const name=btn.dataset.name||'';
      try{
        const response=await fetch('/cgi-bin/be-mesh-api',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'download-backup',token:state.token,name})});
        if(response.status===401){lockSession();throw new Error(t('needLogin'));}
        if(!response.ok){let e={};try{e=await response.json();}catch(_){}throw new Error(e.message||`HTTP ${response.status}`);}
        const blob=await response.blob(), url=URL.createObjectURL(blob), a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);toast(state.lang==='ar'?'بدأ تنزيل النسخة الاحتياطية':'Backup download started');
      }catch(e){toast(e.message,true);}
      return;
    }
    if(act==='backup-compare'){
      const a=$('#backup-a')?.value||'', b=$('#backup-b')?.value||'';
      if(!a||!b||a===b){toast(state.lang==='ar'?'اختر نسختين مختلفتين للمقارنة.':'Choose two different backups.',true);return;}
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-backup-admin',['compare',a,b],true);state.backupDiff=(r.message||'')+'\n'+(r.details||'');toast(r.message||t('success'));});return;
    }
    if(act==='backup-create'){
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-backup-admin',['create'],true);toast(r.message||t('success'));});return;
    }
    if(act==='restore-plan'){
      const name=$('#backup-select')?.value;if(!name){toast(t('selectBackup'),true);return;}
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-backup-admin',['plan-restore',name],true);let ch='';(r.facts||[]).forEach(f=>{if((f.label||'').includes('التأكيد')||(f.label||'').toLowerCase().includes('confirm'))ch=f.value;});state.restore={name,challenge:ch,message:r.message};render();});return;
    }
    if(act==='restore-apply'){
      const challenge=$('#restore-challenge')?.value||'', name=btn.dataset.name;
      if(!challenge){toast(t('restoreChallenge'),true);return;}
      if(!confirm(state.lang==='ar'?'سيتم استبدال /etc/config في RAM الحالية. هل تؤكد؟':'This replaces /etc/config in current RAM. Continue?'))return;
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-backup-admin',['apply-restore',name,challenge],true);state.restore=null;toast(r.message||t('success'));});return;
    }
    if(act==='files-search'){
      const path=$('#file-path')?.value||'/etc/config', query=$('#file-search-query')?.value.trim()||'';
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-files-read',['search',path,query]);state.fileSearchResults=r.results||[];toast(state.lang==='ar'?`تم فحص ${num(r.scanned_files)} ملفاً ووجد ${num(r.count)} نتيجة.`:`Scanned ${num(r.scanned_files)} files; ${num(r.count)} matches.`);});return;
    }
    if(act==='files-list'){
      const path=$('#file-path')?.value||'/etc/config';
      await action(async()=>{const r=await fileExec('/usr/libexec/ero1-files-read',['list',path]);state.filesPath=path;state.filesEntries=r.entries||[];state.fileContent=null;render();});return;
    }
    if(act==='files-dir'){
      await action(async()=>{const path=btn.dataset.path;const r=await fileExec('/usr/libexec/ero1-files-read',['list',path]);state.filesPath=path;state.filesEntries=r.entries||[];state.fileContent=null;render();});return;
    }
    if(act==='files-read'){
      await action(async()=>{const path=btn.dataset.path;const r=await fileExec('/usr/libexec/ero1-files-read',['read',path]);state.fileContent=r.content||'';state.fileReadPath=path;render();});return;
    }
  });

  $('#language')?.addEventListener('click',()=>{state.lang=state.lang==='ar'?'en':'ar';$('#language').textContent=state.lang==='ar'?'EN':'عربي';try{localStorage.setItem('be-mesh-lang',state.lang);}catch(_){}render();});
  $('#theme-selector')?.addEventListener('change',e=>applyTheme(e.target.value));
  try{applyTheme(localStorage.getItem('be-mesh-theme')||'aurora',false);}catch(_){applyTheme('aurora',false);}
  $('#refresh')?.addEventListener('click',async()=>{await refreshData();toast(t('refreshOk'));});
  $('#login-open')?.addEventListener('click',()=>{if(state.token)logout();});
  $('#login-submit')?.addEventListener('click',async()=>{
    const pass=$('#login-password').value; const err=$('#login-error');err.hidden=true;
    try{await login(pass);}catch(e){err.textContent=e.message||t('loginFail');err.hidden=false;$('#login-password').value='';$('#login-password').focus();}
  });
  $('#login-password')?.addEventListener('keydown',e=>{if(e.key==='Enter')$('#login-submit')?.click();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!state.token){e.preventDefault();e.stopPropagation();}},true);
  const search=$('#settings-search');
  const searchMap=[['كلمة المرور','users'],['password','users'],['تسجيل الدخول','users'],['login','users'],['جهاز','devices'],['device','devices'],['إيقاف الإنترنت','devices'],['parental','devices'],['رقابة أبوية','devices'],['مراقبة الاستهلاك','overview'],['traffic','overview'],['سرعة','qos'],['bandwidth','qos'],['dns','dhcp'],['dhcp','dhcp'],['قناة','wireless'],['channel','wireless'],['wifi','wireless'],['واي فاي','wireless'],['انترنت','internet'],['internet','internet'],['nat','internet'],['حماية','security'],['firewall','security'],['نسخ','backup'],['backup','backup'],['توجيه','routing'],['route','routing'],['وقت','system'],['timezone','system'],['تشخيص','diagnostics'],['diagnostic','diagnostics'],['usb','usb'],['vlan','bridge'],['مراقبة','overview'],['استهلاك','overview'],['منافذ','security'],['منفذ','security'],['نسخة احتياطية','backup'],['استعادة','backup'],['ملفات','files'],['خريطة الشبكة','overview'],['سرعة كل جهاز','qos'],['جدولة','services'],['ddns','internet'],['vpn','internet']];
  search?.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const q=search.value.trim().toLowerCase();const match=searchMap.find(x=>q.includes(x[0]));if(match){navigate(match[1]);search.value='';}else toast(state.lang==='ar'?'لم أعثر على قسم مطابق. جرّب كلمة أخرى.':'No matching section found.',true);});

  try{if(localStorage.getItem('be-mesh-lang')==='en')$('#language').click();}catch(_){}
  lockSession();
})();
