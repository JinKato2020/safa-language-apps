// Actual TSX screens and persistence provider through DOM adapters. Native gestures/audio are not simulated as device proof.
const fs=require('fs'),path=require('path'),ts=require('typescript'),assert=require('assert/strict');
const VERSION=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../expo-app/app.json'),'utf8')).expo.version;
const ROOT=path.resolve(__dirname,'../..'),work=path.resolve(process.argv[2]||'.work-beginner/ui');fs.mkdirSync(work,{recursive:true});fs.mkdirSync(path.join(work,'previews'),{recursive:true});
const source=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
const modules={};for(const[p,file]of[['react','react.production.js'],['react/jsx-runtime','react-jsx-runtime.production.js'],['react-dom','react-dom.production.js'],['react-dom/client','react-dom-client.production.js'],['scheduler','scheduler.production.js']])modules[p]=fs.readFileSync(path.join(path.dirname(require.resolve(p.split('/')[0]+'/package.json')),'cjs',file),'utf8');
for(const name of ['textDirection','nepaliDictionary','SettingsContext','letterPresentation','vocabularyQuiz','PuzzleBoard','puzzleDrag','practicePool','freePractice','guidedPractice','LearningSound','learning','learningCopy','LearningContext','LearningLaunch','StudyHeader','themeLabels','theme','l1','transliterate','grammarReading','grammarPresentation'])modules[name]=compile(source(`packages/shared/src/${name}.${['SettingsContext','PuzzleBoard','LearningContext','LearningLaunch','LearningSound','StudyHeader'].includes(name)?'tsx':'ts'}`));
for(const name of ['SimilarSoundsScreen','NepaliDictionaryScreen','VocabularyQuizScreen','SettingsScreen','VocabCategoryScreen','VocabDirectionScreen','FlashcardScreen','FreePracticeScreen','GuidedPracticeScreen','ExampleStudyScreen','LearningHomeScreen','LettersSoundsScreen','PracticeScreen','GrammarGuideScreen','GrammarLibraryScreen','ThemeScreen'])modules[name]=compile(source(`packages/shared/src/screens/${name}.tsx`));
modules.StudyIntro=compile(source('packages/shared/src/StudyIntro.tsx'));
modules.studyScreenSettings=compile(source('packages/shared/src/studyScreenSettings.ts'));
modules['nepaliScreenContent.json']='module.exports='+source('packages/shared/src/nepaliScreenContent.json');
modules.entitlement=compile(source('packages/shared/src/entitlement.tsx'));
modules.compose=compile(source('聞いて話せるネパール語/expo-app/src/pack/compose.ts'));
const quizAudio=Object.fromEntries([...source('聞いて話せるネパール語/expo-app/src/pack/quizAudio.ts').matchAll(/^\s*(".*"): require\(/gm)].map((match,i)=>[JSON.parse(match[1]),i+1]));
const core=JSON.parse(source('聞いて話せるネパール語/expo-app/data/ota-baseline/core.json'));
core.similarSounds=JSON.parse(source('聞いて話せるネパール語/expo-app/data/similar-sounds.json'));
core.grammarGuideAudio=JSON.parse(source('聞いて話せるネパール語/expo-app/data/grammar-guide-audio.json'));
const overlays={},strings={};for(const lang of ['ja','en']){overlays[lang]=JSON.parse(source(`聞いて話せるネパール語/expo-app/data/overlays/${lang}.json`));strings[lang]=JSON.parse(source(`聞いて話せるネパール語/expo-app/src/i18n/${lang}.json`));}
if(process.argv.some(a=>a.startsWith('--korean-'))){
  overlays.ko=JSON.parse(source('聞いて話せるネパール語/expo-app/data/overlays/ko.json'));strings.ko=JSON.parse(source('聞いて話せるネパール語/expo-app/src/i18n/ko.json'));
  for(const[group,values]of Object.entries(strings.en))for(const[key,value]of Object.entries(values)){
    const translated=strings.ko[group]?.[key];assert.equal(typeof translated,'string',`${group}.${key}`);
    if(value.startsWith('https://')){assert.equal(translated,value);continue;}
    assert(/[가-힣]/.test(translated),`Untranslated UI: ${group}.${key}`);
    const expected=[...new Set(value.match(/\{\{\w+\}\}/g)??[])].filter(p=>!(group==='courseCopy'&&key==='c_3ec230bb4da9'&&p==='{{p1}}')).sort();
    assert.deepEqual([...new Set(translated.match(/\{\{\w+\}\}/g)??[])].sort(),expected,`${group}.${key}`);
  }
}
const puzzleAlignment=process.argv.includes('--puzzle-alignment');
const arabicAlignment=process.argv.includes('--arabic-alignment')||puzzleAlignment;
const arabicFoundation=process.argv.includes('--arabic-foundation');
const arabicDictionary=process.argv.includes('--arabic-dictionary');
const arabicModes=process.argv.includes('--arabic-modes');
const studyModes=process.argv.includes('--study-modes');
const grammarClarity=process.argv.includes('--grammar-clarity');
const guideAudio=process.argv.includes('--guide-audio');
for(const name of ['grammarGuideAudio','grammarGuideText']) modules[name]=compile(source(`packages/shared/src/${name}.ts`));
const homeNotices=process.argv.includes('--home-notices');
const tabDesigns=process.argv.includes('--tab-designs');
modules.Text=compile(source('packages/shared/src/Text.tsx'));
modules.tabAppearance=compile(source('packages/shared/src/tabAppearance.tsx'));
if(homeNotices){
  modules.Announcements=compile(source('聞いて話せるネパール語/expo-app/src/notices/Announcements.tsx'));
  for(const lang of ['ko','ar']){
    overlays[lang]=JSON.parse(source(`聞いて話せるネパール語/expo-app/data/overlays/${lang}.json`));
    strings[lang]=JSON.parse(source(`聞いて話せるネパール語/expo-app/src/i18n/${lang}.json`));
  }
}
const screenConfig=process.argv.includes('--screen-content');
const tapPronunciation=process.argv.includes('--tap-pronunciation');
if(tabDesigns||studyModes||grammarClarity||guideAudio||screenConfig||tapPronunciation)for(const lang of ['ko','ar']){
  overlays[lang]=JSON.parse(source(`聞いて話せるネパール語/expo-app/data/overlays/${lang}.json`));
  strings[lang]=JSON.parse(source(`聞いて話せるネパール語/expo-app/src/i18n/${lang}.json`));
}
if(arabicFoundation||arabicDictionary||arabicModes||arabicAlignment){
  strings.ar=JSON.parse(source('聞いて話せるネパール語/expo-app/src/i18n/ar.json'));
  strings.ko=JSON.parse(source('聞いて話せるネパール語/expo-app/src/i18n/ko.json'));
  // Verify exactly the release overlay, without a preview translation fallback.
  overlays.ar=JSON.parse(source('聞いて話せるネパール語/expo-app/data/overlays/ar.json'));
  assert.equal(overlays.ar.l1,'ar');
  modules.Text=compile(source('packages/shared/src/Text.tsx'));
}
if(arabicModes||arabicAlignment||studyModes)modules.ListeningScreen=compile(source('packages/shared/src/screens/ListeningScreen.tsx'));
if(puzzleAlignment)overlays.ko=JSON.parse(source('聞いて話せるネパール語/expo-app/data/overlays/ko.json'));
if(arabicAlignment)modules.ModalDropdown=compile(source('packages/shared/src/ModalDropdown.tsx'));
const code=`
const modules=${JSON.stringify(modules)},cache={},overlays=${JSON.stringify(overlays)},strings=${JSON.stringify(strings)},core=${JSON.stringify(core)};
const quizAudio=${JSON.stringify(quizAudio)};
function require(n){if(n.startsWith('.'))n=n.split('/').pop();if(cache[n])return cache[n].exports;const m={exports:{}};cache[n]=m;if(!modules[n])throw Error('Missing '+n);new Function('require','module','exports','process',modules[n])(require,m,m.exports,{env:{NODE_ENV:'production'}});return m.exports;}
const React=require('react'),h=React.createElement;window.caseInfo={lang:'ja',scale:1};window.route={name:'HomeTab'};window.events=[];window.failStorage=false;
const flat=s=>Object.assign({},...(Array.isArray(s)?s.flat(Infinity):[s]).filter(Boolean));
function css(style,view=false){const s=flat(style),out=view?{position:'relative',display:'flex',flexDirection:'column',flexShrink:0,minWidth:0,minHeight:0,borderWidth:0,borderStyle:'solid'}:{};for(const[k,v]of Object.entries(s)){
if(k==='writingDirection')out.direction=v;else if(k==='paddingHorizontal'){out.paddingLeft=v;out.paddingRight=v;}else if(k==='paddingVertical'){out.paddingTop=v;out.paddingBottom=v;}else if(k==='marginHorizontal'){out.marginLeft=v;out.marginRight=v;}else if(k==='marginVertical'){out.marginTop=v;out.marginBottom=v;}else if(k==='lineHeight')out[k]=v*window.caseInfo.scale+'px';else if(k==='fontSize')out[k]=v*window.caseInfo.scale;else out[k]=v;}return out;}
const View=React.forwardRef((p,ref)=>{const el=React.useRef(null),gesture=React.useRef(null);React.useImperativeHandle(ref,()=>({measureInWindow:cb=>{const r=el.current.getBoundingClientRect();cb(r.x,r.y,r.width,r.height);}}));React.useEffect(()=>{const node=el.current;if(!p.onLayout||!node)return;const r=new ResizeObserver(()=>{if(el.current===node)p.onLayout({nativeEvent:{layout:{width:node.clientWidth,height:node.clientHeight}}});});r.observe(node);return()=>r.disconnect();},[p.onLayout]);const event=e=>({nativeEvent:{pageX:e.clientX,pageY:e.clientY}});const state=e=>({x0:gesture.current.x,y0:gesture.current.y,moveX:e.clientX,moveY:e.clientY,dx:e.clientX-gesture.current.x,dy:e.clientY-gesture.current.y,numberActiveTouches:1});return h('div',{ref:el,'data-testid':p.testID,style:{...css(p.style,true),...(p.pointerEvents==='none'?{pointerEvents:'none'}:{})},onPointerDown:e=>{if(p._pan){gesture.current={x:e.clientX,y:e.clientY,active:false};(e.target.closest('button')??el.current).setPointerCapture(e.pointerId);}},onPointerMoveCapture:e=>{if(!p._pan||!gesture.current)return;const g=state(e);if(!gesture.current.active&&p._pan.onMoveShouldSetPanResponderCapture?.(event(e),g)){gesture.current.active=true;el.current.setPointerCapture(e.pointerId);p._pan.onPanResponderGrant?.(event(e),g);}if(gesture.current.active)p._pan.onPanResponderMove?.(event(e),g);},onPointerUpCapture:e=>{if(gesture.current?.active)p._pan.onPanResponderRelease?.(event(e),state(e));p.onTouchEnd?.(event(e));gesture.current=null;},onPointerCancel:e=>{if(gesture.current?.active)p._pan.onPanResponderTerminate?.();p.onTouchCancel?.();gesture.current=null;}},p.children);});
// Fabric iOS swaps physical alignment for RTL Yoga nodes. CSS alone misses this bug.
const LayoutDirection=React.createContext('ltr');
function withLayout(Component){return React.forwardRef((p,ref)=>{const inherited=React.useContext(LayoutDirection),style=flat(typeof p.style==='function'?p.style({pressed:false}):p.style);return h(LayoutDirection.Provider,{value:style.direction&&style.direction!=='inherit'?style.direction:inherited},h(Component,{...p,ref}));});}
function Text(p){
  const inherited=React.useContext(LayoutDirection),s=flat(p.style),yoga=s.direction&&s.direction!=='inherit'?s.direction:inherited;
  let alignment=s.textAlign;
  if(${arabicAlignment}&&yoga==='rtl')alignment=alignment==='right'?'left':alignment==='left'?'right':alignment;
  const textStyle=css(p.style);textStyle.direction=s.writingDirection??'inherit';
  return h(LayoutDirection.Provider,{value:yoga},h('span',{'data-testid':p.testID,'data-native-text':'true','data-requested-align':s.textAlign,'data-yoga-direction':yoga,role:p.accessibilityRole==='header'?'heading':p.accessibilityRole,onClick:p.onPress,'aria-label':p.accessibilityLabel,style:{whiteSpace:'pre-wrap',overflowWrap:'anywhere',...textStyle,textAlign:alignment}},p.children));
}
function Pressable(p){const timer=React.useRef();React.useEffect(()=>()=>clearTimeout(timer.current),[]);const stop=()=>clearTimeout(timer.current);return h('button',{'aria-label':p.accessibilityLabel,'aria-expanded':p.accessibilityState?.expanded,'aria-selected':p.accessibilityState?.selected,'aria-checked':p.accessibilityState?.checked,disabled:p.disabled,onClick:p.onPress,onPointerDown:e=>{if(p.disabled)return;p.onPressIn?.();const event={nativeEvent:{pageX:e.clientX,pageY:e.clientY}};if(p.onLongPress)timer.current=setTimeout(()=>p.onLongPress(event),p.delayLongPress??500);},onPointerUp:stop,onPointerLeave:stop,onPointerCancel:stop,'data-testid':p.testID,role:['tab','radio'].includes(p.accessibilityRole)?p.accessibilityRole:undefined,style:{font:'inherit',textAlign:'left',...css(typeof p.style==='function'?p.style({pressed:false}):p.style,true)}},typeof p.children==='function'?p.children({pressed:false}):p.children);}
const ScrollView=React.forwardRef((p,ref)=>{const el=React.useRef(null);React.useImperativeHandle(ref,()=>({scrollTo:({y})=>el.current.scrollTo(0,y),scrollToEnd:()=>el.current.scrollTo(0,el.current.scrollHeight)}));return h('div',{ref:el,'data-testid':p.testID,style:{scrollbarGutter:'stable',overflowY:p.horizontal||p.scrollEnabled===false?'hidden':'auto',overflowX:p.horizontal?'auto':'hidden',flex:p.horizontal?'0 0 auto':1,minHeight:0,...css(p.style,true)}},h('div',{style:{...css(p.contentContainerStyle,true),...(p.horizontal?{flexDirection:'row',width:'max-content'}:{}),...(flat(p.contentContainerStyle).flexGrow?{minHeight:'100%'}:{})}},p.children));});
const heroPath=${JSON.stringify('file:///'+path.join(ROOT,'聞いて話せるネパール語/expo-app/assets/hero/grammar.jpg').replaceAll('\\','/'))};
const Image=p=>h('img',{src:p.source===1?heroPath:p.source?.uri,style:{objectFit:p.resizeMode,...css(p.style)}});Image.resolveAssetSource=()=>({width:1200,height:400});
cache['react-native']={exports:{Platform:{OS:'ios'},Alert:{alert:(...args)=>window.alerts.push(args)},Linking:{openURL:async url=>window.links.push(url)},Share:{share:async()=>{}},Switch:()=>null,PanResponder:{create:config=>({panHandlers:{_pan:config}})},AppState:{addEventListener:()=>({remove:()=>{}})},View:withLayout(View),Text,Pressable:withLayout(Pressable),ScrollView:withLayout(ScrollView),Modal:p=>p.visible?h('div',{role:'dialog'},p.children):null,TextInput:p=>h('input',{'data-testid':p.testID,'aria-label':p.accessibilityLabel,value:p.value,onChange:e=>p.onChangeText(e.target.value),placeholder:p.placeholder,style:css(p.style)}),FlatList:p=>h(ScrollView,{style:p.style,contentContainerStyle:p.contentContainerStyle},p.ListHeaderComponent,p.data.length?null:p.ListEmptyComponent,p.data.map((item,index)=>h(React.Fragment,{key:p.keyExtractor(item)},p.renderItem({item,index})))),Image,Animated:{View},StyleSheet:{create:x=>x,flatten:flat},useWindowDimensions:()=>({width:innerWidth,height:innerHeight,fontScale:window.caseInfo.scale})}};
if(!modules.Text)cache.Text={exports:{Text}};
cache.i18n={exports:{useI18n:()=>({lang:window.caseInfo.lang,langs:Object.keys(strings),setLang:()=>{},copy:(key,ja,en,vars={})=>{let s=['ko','ar'].includes(window.caseInfo.lang)?strings[window.caseInfo.lang].courseCopy[key]??en:window.caseInfo.lang==='en'?en:ja;for(const[k,v]of Object.entries(vars))s=s.split('{{'+k+'}}').join(String(v));return s;},t:(key,vars={})=>{let s=key.split('.').reduce((v,k)=>v?.[k],strings[window.caseInfo.lang])??key;for(const[k,v]of Object.entries(vars))s=String(s).split('{{'+k+'}}').join(String(v));return s;}})}};
if(!modules.ModalDropdown)cache.ModalDropdown={exports:{ModalDropdown:p=>h('span',null,p.value)}};cache['expo-application']={exports:{nativeBuildVersion:'test'}};window.alerts=[];window.links=[];window.devCalls=[];window.devAvailable=true;window.devResult='unavailable';cache.settingsDevelopment={exports:{useSettingsDevelopment:()=>window.devAvailable?{showReview:async()=>{window.devCalls.push('review');return window.devResult;},showRequest:()=>window.devCalls.push('request')}:null}};
cache.PosterContext={exports:{usePosterLessons:()=>[]}};
cache.AppDataContext={exports:{useAppData:()=>window.data}};
const realEntitlement=require('entitlement');cache.entitlement={exports:{...realEntitlement,useEntitlement:()=>window.testEntitlement??{isPro:true,freeThemes:Infinity}}};
cache['react-native-safe-area-context']={exports:{useSafeAreaInsets:()=>({top:20,bottom:0,left:0,right:0})}};
cache['react-native-svg']={exports:{__esModule:true,default:p=>h('svg',p),...Object.fromEntries(['Line','Path','Polyline','Rect','Circle','Ellipse','Polygon'].map(n=>[n,p=>h(n.toLowerCase(),p)]))}};
cache.useCardFlip={exports:{useCardFlip:()=>({flip:cb=>cb(),animatedStyle:{}})}};
cache.useHorizontalSwipe={exports:{useHorizontalSwipe:()=>({})}};
cache['expo-audio']={exports:{useAudioPlayer:src=>{const p=React.useMemo(()=>({source:src,seekTo:async()=>{},pause:()=>window.activeAudio.delete(p),play:()=>{window.activeAudio.add(p);window.events.push(['audio',src]);}}),[src]);React.useEffect(()=>()=>window.activeAudio.delete(p),[p]);return p;},useAudioPlayerStatus:p=>({isLoaded:!!p.source,playing:false,didJustFinish:window.finishedPlayer===p||window.audioEnded})}};
cache['@react-native-async-storage/async-storage']={exports:{getItem:async k=>localStorage.getItem(k),setItem:async(k,v)=>{if(window.failStorage)throw Error('full');localStorage.setItem(k,v);}}};
window.focusEnds=new Set();const nav={setParams:params=>{window.route={...window.route,params:{...window.route.params,...params}};window.redraw();},isFocused:()=>true,canGoBack:()=>window.stack.length>0,navigate:(name,params)=>{window.events.push(['navigate',name,params]);window.stack.push(window.route);window.route={name,params};window.redraw();},replace:(name,params)=>{window.events.push(['replace',name,params]);window.route={name,params};window.redraw();},goBack:()=>{window.route=window.stack.pop()??{name:'HomeTab'};window.redraw();},setOptions:options=>{const next={...window.screenOptions,...options};if(JSON.stringify(next)===JSON.stringify(window.screenOptions))return;window.screenOptions=next;window.redraw?.();}};
cache['@react-navigation/native']={exports:{useNavigation:()=>nav,useRoute:()=>window.route,useFocusEffect:cb=>React.useEffect(()=>{const end=cb();window.focusEnds.add(end);return()=>{window.focusEnds.delete(end);end?.();};},[cb])}};
cache.heroImages={exports:{useHeroImage:()=>1,ModeHero:()=>h('img',{src:${JSON.stringify('file:///'+path.join(ROOT,'聞いて話せるネパール語/expo-app/assets/hero/grammar.jpg').replaceAll('\\','/'))},style:{width:'100%',aspectRatio:'3/1',objectFit:'contain',borderRadius:16}})}};
const resolveGuideImage=async image=>window.testGuideImage?.(image)??null;
cache.grammarGuide={exports:{useGrammarGuide:()=>window.data.GRAMMAR_GUIDE,useGrammarGuideImageResolver:()=>resolveGuideImage}};
const root=require('react-dom/client').createRoot(document.getElementById('root')),Provider=require('LearningContext').LearningProvider,SettingsProvider=require('SettingsContext').SettingsProvider;let generation=0;
const AudioProvider=require('LearningSound').LearningAudioProvider,resolveAudio=async a=>({uri:a.url});
// Listening UI adapter records requests; native playback is verified separately.
cache.ListeningAudioContext={exports:{useListeningAudio:()=>({active:true,isGrammarSrc:window.route.params?.source==='grammar',themeId:window.route.params?.themeId??1,levelId:window.route.params?.levelId??1,index:0,playing:false,firstLang:'ne',phase:'first',activeLang:'ne',...window.listeningPhase,startSession:p=>window.events.push(['listenStart',p]),togglePlay:()=>window.events.push(['listenToggle']),go:n=>window.events.push(['listenGo',n])})}};
cache['react-native'].exports.Animated.Value=class{constructor(value){this.value=value;}stopAnimation(){}setValue(value){this.value=value;}};
const names={SimilarSounds:'SimilarSoundsScreen',NepaliDictionary:'NepaliDictionaryScreen',SettingsMain:'SettingsScreen',SettingsTab:'SettingsScreen',VocabCategory:'VocabCategoryScreen',VocabDirection:'VocabDirectionScreen',Flashcard:'FlashcardScreen',HomeTab:'LearningHomeScreen',LearningPath:'LettersSoundsScreen',LettersSounds:'LettersSoundsScreen',Practice:'PracticeScreen',GrammarGuide:'GrammarGuideScreen',GrammarLibrary:'GrammarLibraryScreen',Theme:'ThemeScreen'};
cache.CultureBreakScreen={exports:{default:require('GrammarGuideScreen').CultureBreakScreen}}; names.CultureBreak='CultureBreakScreen';
if(modules.ListeningScreen)names.Listening='ListeningScreen';
function Frame(){document.getElementById('root').style.direction=window.caseInfo.lang==='ar'?'rtl':'ltr';const[count,setCount]=React.useState(0);window.redraw=()=>setCount(x=>x+1);const name=names[window.route.name];return h(LayoutDirection.Provider,{value:window.caseInfo.lang==='ar'?'rtl':'ltr'},['SimilarSounds','NepaliDictionary','VocabCategory','VocabDirection','Flashcard','Practice','LettersSounds','LearningPath','GrammarLibrary','CultureBreak'].includes(window.route.name)?h(require('StudyHeader').default,{navigation:nav,options:{title:window.screenOptions?.title??window.route.name}}):null,name?h(require(name).default,{key:window.route.name+JSON.stringify(window.route.params??{})}):h('div',null,window.route.name));}
if(modules.Announcements){
  const Native=cache['react-native'].exports;
  Native.SafeAreaView=Native.View;Native.ActivityIndicator=()=>h('span',null,'Loading');
  const home=require('LearningHomeScreen');
  cache['@safa/shared']={exports:{Text:require('Text').Text,HomeTile:home.HomeTile,useI18n:require('i18n').useI18n}};
  cache.noticeApi={exports:{
    getNotices:async(lang,id)=>window.testNotices.filter(item=>!id||item.id===id).map(item=>({...item,title:lang+' '+item.title})),
    noticesConfigured:true,parseNotices:value=>value,toNoticeLanguage:value=>value,
  }};
  cache.useNoticePush={exports:{supportsNoticePush:false,useNoticePush:(_lang,open)=>{
    window.noticeTap=open;return {status:'off',wantsPush:false,busy:false,change:()=>{}};
  }}};
  window.testNotices=[];
  const useAnnouncements=require('Announcements').useAnnouncements;
  const OriginalHome=home.default;
  home.default=function NoticeHome(){
    const {card,modal}=useAnnouncements();
    return h(React.Fragment,null,h(OriginalHome,{accessory:card}),h('div',{style:{flex:'0 0 80px'}}),modal);
  };
}
window.boot=async(lang='ja',clear=false,route={name:'HomeTab'},scale=1)=>{if(clear)localStorage.clear();window.caseInfo={lang,scale};window.route=route;window.stack=[];window.events=[];window.activeAudio=new Set();window.audioEnded=false;
const neAudio={},neGram={},l1Audio={},l1Gram={};for(const[k,rows]of Object.entries(core.examplesNe))rows.forEach((_,i)=>{neAudio[k+'-'+(i+1)]='ne/'+k+'-'+(i+1);l1Audio[k+'-'+(i+1)]=lang+'/'+k+'-'+(i+1);});for(const[k,id]of Object.entries(core.grammarAudioRefs??Object.fromEntries(Object.entries(core.grammarNe).flatMap(([t,rows])=>rows.map((_,i)=>[t+'-'+(i+1),t+'-'+(i+1)]))))){if(id){neGram[id]='ne/'+id;l1Gram[id]=lang+'/'+id;}}
window.data=require('compose').composePack({...core,nepaliAudio:neAudio,nepaliGrammarAudio:neGram},{...overlays[lang],nativeLang:lang,l1Audio,l1GrammarAudio:l1Gram},{version:'test',quizAudio});window.data.review={iosAppId:'6771720689'};
require('react-dom').flushSync(()=>root.render(h(SettingsProvider,{storageKey:'test-settings',key:++generation,defaults:${tabDesigns || homeNotices ? "{tabDesign:'minimal'}" : 'undefined'}},h(Provider,{storageKey:'test-study'},h(AudioProvider,{resolve:resolveAudio},h(Frame))))));await new Promise(r=>setTimeout(r,30));};
window.textAlignmentFixture=(layout,alignment)=>{
  window.caseInfo={lang:'ja',scale:1};const SharedText=require('Text').Text;
  require('react-dom').flushSync(()=>root.render(h(SettingsProvider,{storageKey:'test-settings',key:++generation},h(LayoutDirection.Provider,{value:layout},h(View,{style:{direction:layout}},
    h(SharedText,{testID:'arabic-fixture',style:alignment?{textAlign:alignment}:{}},'نص عربي ' ,h(React.Fragment,null,h(SharedText,{style:{fontWeight:'700'}},'للتعلّم'))),
    h(Text,{testID:'raw-fixture',style:{textAlign:'right',writingDirection:'rtl'}},'نص عربي'),
    h(SharedText,{testID:'nepali-fixture'},'म विद्यार्थी हुँ।'),h(SharedText,{testID:'roman-fixture'},'ma vidyārthī hũ'))))));
};
window.navigate=nav.navigate;window.boot();
`;
fs.writeFileSync(path.join(work,'index.js'),code);fs.writeFileSync(path.join(work,'index.html'),'<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;font-family:Arial,"Nirmala UI","Yu Gothic UI",sans-serif}#root{height:100vh;display:flex;flex-direction:column}button{background:none;cursor:pointer}</style><div id="root"></div><script src="index.js"></script>');
(async()=>{
  const {chromium}=require('C:/Users/jwpsa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
  try {
    const page=await browser.newPage();page.setDefaultTimeout(6000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const openSavedPractice=()=>page.evaluate(()=>{
      const {item,session}=JSON.parse(localStorage.getItem('test-study')).resume;
      window.navigate('Practice',require('learning').practiceParams(item,session));
    });
    await page.goto('file:///'+path.join(work,'index.html').replaceAll('\\','/'));
    if(tapPronunciation){
      const by=id=>page.getByTestId(id);
      const soundCount=()=>page.evaluate(()=>window.events.filter(e=>e[0]==='audio').length);
      const play=async(control,url)=>{
        const count=await soundCount();
        await by(control).click();
        await page.waitForFunction(({url,count})=>{
          const events=window.events.filter(e=>e[0]==='audio');
          return events.length===count+1&&events.at(-1)[1].uri===url;
        },{url,count});
      };
      const checkStaticDetail=async(id,text)=>{
        const detail=by(id);
        if(text)assert((await detail.innerText()).includes(text));
        assert.notEqual(await detail.getAttribute('role'),'button');
        const count=await soundCount();
        await detail.click();
        assert.equal(await soundCount(),count);
      };
      for(const lang of ['ja','en','ko','ar']){
        await page.evaluate(lang=>window.boot(lang,true,{name:'HomeTab'}),lang);
        for(const [card,intro] of [['home-culture-break','culture-intro'],['home-dictionary','dictionary-intro']]){
          await by(card).click();await by(intro).getByRole('heading').waitFor();
          assert.equal(await by(intro).evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(227, 235, 245)');
          await by('study-back').click();
        }
        await by('home-letters').click();
        const letters=await page.evaluate(lang=>require('letterPresentation').prepareLetterPresentation(window.data.LETTERS_SOUNDS,lang),lang);
        for(const id of ['start','vowels','marks']){
          const section=letters.sections.find(s=>s.id===id);
          const sample=section.samples.find(s=>s.audio&&s.examples?.length)??section.samples.find(s=>s.audio);
          await by('letters-category-'+id).click();
          assert.equal(await page.getByText('▶',{exact:false}).count(),0);
          await play('letters-play-'+sample.id,sample.audio.url);
          await checkStaticDetail('letters-selection-glyph',sample.ne);
          if(sample.examples?.length)await play('letters-play-word-0',sample.examples[0].audio.url);
          await by('letters-library').click();
        }
        for(const id of ['combinations','conjuncts']){
          const isConjunct=id==='conjuncts';
          const row=isConjunct?letters.conjunctCombinations[0]:letters.combinations.find(r=>r.consonant==='ख');
          const base=letters.sections.find(s=>s.id==='conjuncts').samples.find(s=>s.ne===row.consonant);
          const selector=by(isConjunct?'letters-conjunct-'+base.id:'letters-consonant-'+row.consonant);
          await by('letters-category-'+id).click();
          const count=await soundCount();
          await selector.click();
          assert.equal(await selector.getAttribute('aria-selected'),'true');
          assert.equal(await soundCount(),count,'The top chart selects a row silently');
          assert.equal(await page.evaluate(()=>window.activeAudio.size),0);
          const sample=isConjunct?row.samples.find(s=>s.examples?.length):row.samples.find(s=>s.ne===row.consonant);
          await checkStaticDetail('letters-selection-glyph',sample.ne);
          await play('letters-play-'+sample.id,sample.audio.url);
          if(isConjunct){
            assert.equal(sample.examples[0].ne,'कक्षा');
            await play('letters-play-word-0',sample.examples[0].audio.url);
          }else{
            await by('letters-symbol-'+row.samples[0].id).click();
            await checkStaticDetail('letters-selection-glyph',row.samples[0].ne);
          }
          await by('letters-library').click();
        }
        await by('letters-category-numbers').click();
        const one=letters.sections.find(s=>s.id==='numbers').samples.find(s=>s.value===1);
        await play('letters-play-'+one.id,one.audio.url);
        await checkStaticDetail('letters-number-word',one.speech);
        for(const mode of ['conversation','grammar']){
          const setup=await page.evaluate(mode=>{
            const pool=require('practicePool'),ref=mode==='conversation'?pool.conversationPuzzleItems(window.data,1,1)[0]:window.data.LEARNING_PATH.steps[0].items[0];
            const session={kind:'course',items:[ref],choiceSeed:42,freePractice:{stage:4,answered:0,puzzleOnly:true}};
            const q=require('freePractice').freePracticeQuestion(window.data,ref,42);
            const src=ref.exerciseId?window.data.LEARNING_PATH.exercises[ref.exerciseId].audio.url:window.data.audio.nepaliAudio[q.sentenceId];
            window.events=[];window.navigate('Practice',require('learning').practiceParams(ref,session));
            return {words:q.answerWords.length,src};
          },mode);
          for(let i=0;i<setup.words;i++){
            assert.equal(await page.evaluate(()=>window.events.filter(e=>e[0]==='audio').length),0);
            await by('free-token-word-'+i).click();
          }
          await page.waitForFunction(src=>{const a=window.events.filter(e=>e[0]==='audio');return a.length===1&&(a[0][1]?.uri??a[0][1])===src;},setup.src);
          await by('free-next').click();await by('free-model').click();
          assert.equal(await page.evaluate(()=>window.events.filter(e=>e[0]==='audio').length),1,'Showing the model is silent');
        }
      }
      assert.deepEqual(errors,[]);console.log('PASS four locales: pastel library headers, letter and word recordings, text-only forms, grammar and conversation puzzle autoplay.');return;
    }
    if(screenConfig){
      const defaults=JSON.parse(source('packages/shared/src/nepaliScreenContent.json'));
      const by=id=>page.getByTestId(id);
      for(const lang of Object.keys(defaults.locales)){
        await page.evaluate(lang=>window.boot(lang,true,{name:'HomeTab'}),lang);
        const copy=defaults.locales[lang], grid=by('home-content-grid');
        await by('home-letters').waitFor();
        assert.equal(await grid.getByRole('button').count(),6);
        await by('home-grammar-lessons').click();
        await by('grammar-lesson-1').waitFor();
        assert.equal(await page.locator('[data-testid^="grammar-lesson-"]').count(),36);
        assert.equal(await page.getByText(copy.library.description,{exact:true}).count(),1);
        const custom=structuredClone(defaults);
        custom.cards.reverse();custom.cards.find(c=>c.id==='vocabulary').visible=false;
        custom.cards[0].target='GrammarLibrary';custom.locales[lang].cardLabels.sounds='★ '+copy.cardLabels.sounds;
        Object.assign(custom.locales[lang].library,{listCaption:'◆ '+copy.library.navTitle,lessonCaption:'●',tags:[],eyebrow:'',description:'',heading:''});
        await page.evaluate(async({lang,custom})=>{
          await window.boot(lang,true,{name:'HomeTab'});window.data={...window.data,studyScreens:custom};window.redraw();
        },{lang,custom});
        await by('home-similar-sounds').getByText('★ '+copy.cardLabels.sounds,{exact:true}).waitFor();
        assert.equal(await grid.getByRole('button').count(),5);
        assert.equal(await grid.getByRole('button').first().getAttribute('data-testid'),'home-similar-sounds');
        assert.equal(await by('home-vocabulary').count(),0);
        await by('home-similar-sounds').click();
        await by('grammar-lesson-1').waitFor();
        assert.equal(await page.getByText('◆ '+copy.library.navTitle,{exact:true}).count(),1);
        assert.equal(await page.getByText('●',{exact:true}).count(),36);
        assert.equal(await page.getByText(copy.library.description,{exact:true}).count(),0);
      }
      await page.evaluate(async defaults=>{
        await window.boot('ja',true,{name:'HomeTab'});
        window.testGuideImage=()=>new Promise(resolve=>{window.completeHero=resolve;});
        window.data.studyScreens={...defaults,heroImage:{width:1200,height:400,sha256:'a'.repeat(64)}};
        window.redraw();
      },defaults);
      const hero=by('home-hero-image').locator('img');
      await page.waitForFunction(()=>typeof window.completeHero==='function');
      assert((await hero.getAttribute('src')).includes('grammar.jpg'),'Bundled photo during download');
      await page.evaluate(()=>window.completeHero({uri:'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'}));
      await page.waitForFunction(()=>document.querySelector('[data-testid="home-hero-image"] img').src.startsWith('data:image'));
      await page.evaluate(()=>{
        window.testGuideImage=()=>Promise.reject(Error('offline'));
        window.data.studyScreens={...window.data.studyScreens,heroImage:{...window.data.studyScreens.heroImage,sha256:'b'.repeat(64)}};
        window.redraw();
      });
      await page.waitForFunction(()=>document.querySelector('[data-testid="home-hero-image"] img').src.includes('grammar.jpg'));
      await by('home-letters').click();
      assert.equal(await page.evaluate(()=>window.route.name),'LettersSounds','Home remains usable offline');
      assert.deepEqual(errors,[]);console.log('PASS OTA home and grammar library: four languages, old-pack fallback, ordering, visibility, retargeting and optional captions.');return;
    }
    if(studyModes){
      const assetModule={exports:{}};
      const folder=path.resolve(__dirname,'../expo-app/src/pack');
      const loadAudio=file=>{const asset=path.resolve(folder,file);assert(fs.statSync(asset).size>600);return file;};
      new Function('require','exports',compile(source('聞いて話せるネパール語/expo-app/src/pack/puzzleAlternatives.ts')))(loadAudio,assetModule.exports);
      const {puzzleAlternatives}=assetModule.exports;
      const clips=Object.entries(puzzleAlternatives).map(([model,alt])=>{
        const bag=s=>s.normalize('NFC').replace(/[।?]/gu,'').split(/\s+/u).sort();
        assert.deepEqual(bag(model),bag(alt.ne));
        assert.notEqual(model,alt.ne);
        return fs.readFileSync(path.resolve(folder,alt.audio)).toString('base64');
      });
      await page.evaluate(async clips=>{
        const ctx=new AudioContext();
        try{for(const clip of clips){
          const buffer=await ctx.decodeAudioData(Uint8Array.from(atob(clip),c=>c.charCodeAt(0)).buffer);
          if(buffer.numberOfChannels!==1||buffer.duration<0.5||!buffer.getChannelData(0).some(v=>Math.abs(v)>0.01))throw Error('Silent or incomplete clip');
        }}finally{await ctx.close();}
      },clips);
      console.log('Decoded '+clips.length+' complete, non-silent recordings.');
      for(const lang of ['ja','en','ko','ar']){
        const by=id=>page.getByTestId(id);
        const listen={name:'Listening',params:{themeId:1,levelId:1}};
        await page.evaluate(({lang,listen})=>window.boot(lang,true,listen),{lang,listen});
        const translated=overlays[lang].examplesL1['1-1'][0];
        const translation=by('listening-translation');
        assert.equal(await translation.getByText(strings[lang].listening.tagJa,{exact:true}).count(),0);
        assert.equal(await by('listening-target').getByText(strings[lang].listening.tagNe,{exact:true}).count(),0);
        assert((await translation.innerText()).includes(translated));
        await by('listening-timed-translation').click();
        assert(!(await translation.innerText()).includes(translated));
        await page.evaluate(()=>{window.listeningPhase={phase:'second',firstLang:'ne',activeLang:'ja'};window.redraw();});
        await translation.getByText(translated,{exact:true}).waitFor();
        assert.deepEqual(await page.locator('[data-testid="listening-translation"], [data-testid="listening-target"]').evaluateAll(es=>es.map(e=>e.dataset.testid)),['listening-target','listening-translation']);
        await page.evaluate(()=>{window.listeningPhase={phase:'first',firstLang:'ja',activeLang:'ja'};window.redraw();});
        assert.deepEqual(await page.locator('[data-testid="listening-translation"], [data-testid="listening-target"]').evaluateAll(es=>es.map(e=>e.dataset.testid)),['listening-translation','listening-target']);
        assert((await translation.innerText()).includes(translated));
        await page.evaluate(({lang,listen})=>{window.listeningPhase=undefined;return window.boot(lang,false,listen);},{lang,listen});
        assert(!(await translation.innerText()).includes(translated),'timing preference survives reopening');
        await page.evaluate(lang=>window.boot(lang,true,{name:'Practice',params:{themeId:1,mode:'grammar',challenge:true}}),lang);
        await by('composition-fold').waitFor();
        assert(await by('composition-prev').isDisabled());
        assert.equal(await by('composition-vocabulary').count(),0);
        const copy=await page.evaluate(lang=>require('learningCopy').learningCopy(lang),lang);
        for(const label of [copy.rating,strings[lang].common.swipeHint,copy.known,copy.again])assert.equal(await page.getByText(label,{exact:true}).count(),0);
        await by('composition-card').click();await by('composition-vocabulary').waitFor();
        await page.waitForFunction(()=>window.events.some(([kind,source])=>kind==='audio'&&source==='ne/1-1'));
        await by('composition-card').click();
        await page.waitForFunction(lang=>window.events.some(([kind,source])=>kind==='audio'&&source===lang+'/1-1'),lang);
        assert.equal(await page.evaluate(()=>window.activeAudio.size),1);
        await by('composition-card').click();await by('composition-vocabulary').waitFor();
        for(const label of [copy.rating,strings[lang].common.swipeHint,copy.known,copy.again])assert.equal(await page.getByText(label,{exact:true}).count(),0);
        await by('composition-next').click();await by('composition-vocabulary').waitFor({state:'detached'});
        assert.equal(await page.evaluate(()=>window.activeAudio.size),0);
        await by('composition-prev').click();
        await page.waitForFunction(()=>JSON.parse(localStorage.getItem('test-study')).resume.item.index===0);
        assert(await by('composition-prev').isDisabled());
        assert.equal(await by('composition-vocabulary').count(),0);
        await by('composition-next').click();
        await page.waitForFunction(()=>JSON.parse(localStorage.getItem('test-study')).resume.item.index===1);
        await by('composition-next').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('test-study')).resume.item.index===2);
        assert.equal(await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('test-study')).ratings).length),1);
        assert.equal(await by('composition-vocabulary').count(),0);
        await page.evaluate(lang=>{
          const prefs=JSON.parse(localStorage.getItem('test-settings'));
          localStorage.setItem('test-settings',JSON.stringify({...prefs,practiceDirection:'ne2ja'}));
          return window.boot(lang,false);
        },lang);
        assert.equal(await by('learning-home').getByRole('button').count(),6,'Stored ratings add no home button');
        await page.evaluate(()=>{
          const {reviewItems,practiceParams}=require('learning');
          const items=reviewItems(JSON.parse(localStorage.getItem('test-study')),window.data,Date.now(),5,'ne2ja');
          window.navigate('Practice',practiceParams(items[0],{kind:'review',items,direction:'ne2ja'}));
        });
        assert.equal(await page.evaluate(()=>window.route.params.studySession.direction),'ne2ja');
        await by('composition-card').click();await by('composition-vocabulary').waitFor();await by('composition-next').click();
        await page.getByText(copy.finish,{exact:true}).waitFor();
        const ratings=await page.evaluate(()=>JSON.parse(localStorage.getItem('test-study')).ratings);
        for(const direction of ['ja2ne','ne2ja'])assert.equal(ratings['grammar:1:1:0:'+direction].result,'supported');
        await page.evaluate(lang=>window.boot(lang,true,{name:'Practice',params:{themeId:30,levelId:3,startIndex:19}}),lang);
        await by('composition-card').click();await by('composition-vocabulary').waitFor();await by('composition-next').click();
        await page.getByText(copy.finish,{exact:true}).waitFor();
        assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('test-study')).resume),undefined);
        for(const mode of ['conversation','grammar']){
          const result=await page.evaluate(({mode,alternatives})=>{
            window.data.puzzleAlternatives=alternatives;
            const path=window.data.LEARNING_PATH,ref=mode==='grammar'?path.steps.flatMap(s=>s.items).find(i=>alternatives[i.ne]):require('practicePool').conversationPuzzleItems(window.data,1,1).find(i=>alternatives[i.ne]);
            const session={kind:'course',items:[ref],position:0,answered:[],choiceSeed:7,freePractice:{stage:4,answered:0,puzzleOnly:true}};
            const {freePracticeQuestion,matchesPuzzle}=require('freePractice'),q=freePracticeQuestion(window.data,ref,7);
            const alt=alternatives[ref.ne],remaining=q.puzzleTokens.filter(t=>t.id.startsWith('word-'));
            const ids=require('practicePool').puzzleSentenceWords(alt.ne).map(w=>remaining.splice(remaining.findIndex(t=>t.text===w),1)[0].id);
            if(!matchesPuzzle(q.puzzleTokens,ids,q.answerWords,alt.ne)||matchesPuzzle(q.puzzleTokens,[...ids].reverse(),q.answerWords,alt.ne))throw Error('answer validation');
            window.navigate('Practice',require('learning').practiceParams(ref,session));
            window.events=[];return {ids,alt};
          },{mode,alternatives:puzzleAlternatives});
          for(const id of result.ids)await by('free-token-'+id).click();
          const completed=by('free-completed-sentence');assert((await completed.innerText()).includes(result.alt.ne));
          await page.waitForFunction(src=>window.events.filter(([k])=>k==='audio').length===1&&window.events.find(([k])=>k==='audio')[1]===src,result.alt.audio);
          await completed.click();await page.waitForFunction(src=>window.events.filter(([k,v])=>k==='audio'&&v===src).length===2,result.alt.audio);
        }
      }
      assert.deepEqual(errors,[]);console.log('PASS JA/EN/KO/AR: translation order/timing/persistence, answer-only vocabulary, grammar/conversation alternative order and matching playback.');return;
    }
    if(puzzleAlignment){
      for(const lang of ['ar','ja','en','ko'])for(const sourceMode of ['grammar','conversation'])for(const[width,scale]of[[390,1],[320,1.2],[768,1]]){
        await page.setViewportSize({width,height:1024});
        await page.evaluate(({lang,sourceMode,scale})=>window.boot(lang,true,{name:'Theme',params:{mode:sourceMode,puzzleOnly:true,guidesOnHome:true}},scale),{lang,sourceMode,scale});
        await page.getByTestId('theme-1').click();await page.getByTestId('free-bank').waitFor();
        const label=page.getByTestId('puzzle-answer-label'),count=page.getByTestId('puzzle-answer-count'),hint=page.getByTestId('puzzle-answer-placeholder');
        const labelBox=await label.boundingBox(),countBox=await count.boundingBox();
        assert(lang==='ar'?labelBox.x>countBox.x:labelBox.x<countBox.x,lang+' heading and counter order');
        assert.equal(await count.evaluate(e=>getComputedStyle(e).direction),'ltr','The completed/total counter never reverses');
        assert(await hint.evaluate(e=>Math.abs(e.getBoundingClientRect().right-e.parentElement.getBoundingClientRect().right)<2),lang+' hint occupies the full answer width');
        if(lang==='ar'){
          assert.equal(await hint.evaluate(e=>getComputedStyle(e).textAlign),'right');
          assert.equal(await hint.evaluate(e=>getComputedStyle(e).direction),'rtl');
        }
        const tiles=await page.locator('[data-testid^="free-token-"]').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y};}));
        for(let i=1;i<tiles.length;i++)if(Math.abs(tiles[i].y-tiles[i-1].y)<2)assert(tiles[i].x>tiles[i-1].x,'Nepali bank stays LTR');
        await page.getByTestId('free-token-word-1').click();await page.getByTestId('free-token-word-0').click();
        const selected=await page.locator('[data-testid^="free-remove-"]').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y};}));
        assert.equal(selected.length,2);if(Math.abs(selected[0].y-selected[1].y)<2)assert(selected[1].x>selected[0].x,'Nepali answer stays LTR');
        await page.getByTestId('free-remove-1').click();await page.getByTestId('free-remove-0').click();await hint.waitFor();
        assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
        if(lang==='ar'&&sourceMode==='grammar')await page.screenshot({path:path.join(work,'previews','puzzle-labels-ar-'+width+'.png')});
      }
      assert.deepEqual(errors,[]);console.log('PASS puzzle UI geometry: Arabic heading/counter and full-width right-aligned instruction; JA/EN/KO unaffected; grammar/conversation at 320/390/768px, LTR Nepali bank/answer, tap/add/remove.');return;
    }
    if(arabicAlignment){
      // Check the exact installed renderer still uses the behavior modelled above.
      const native=source('node_modules/react-native/ReactCommon/react/renderer/textlayoutmanager/platform/ios/react/renderer/textlayoutmanager/RCTAttributedTextUtils.mm');
      assert(native.includes('textAlignment = TextAlignment::Left;')&&native.includes('textAlignment = TextAlignment::Right;'));
      const audit=async label=>{
        const result=await page.evaluate(()=>{
          const all=[...document.querySelectorAll('[data-native-text]')].filter(e=>!e.parentElement.closest('[data-native-text]')&&e.getClientRects().length);
          const arabic=all.filter(e=>/[\u0620-\u064a]/.test(e.textContent));
          const wrong=arabic.filter(e=>{const s=getComputedStyle(e);return s.direction!=='rtl'||!['right','center'].includes(s.textAlign);}).map(e=>({text:e.textContent.slice(0,90),align:getComputedStyle(e).textAlign,dir:getComputedStyle(e).direction}));
          return {count:arabic.length,wrong,overflow:document.documentElement.scrollWidth>innerWidth+2};
        });
        assert(result.count>0,label+' Arabic text');assert.deepEqual(result.wrong,[],label);assert.equal(result.overflow,false,label+' overflow');return result.count;
      };
      for(const layout of ['ltr','rtl'])for(const alignment of [undefined,'left','right','center']){
        await page.evaluate(({layout,alignment})=>window.textAlignmentFixture(layout,alignment),{layout,alignment});
        assert.equal(await page.getByTestId('raw-fixture').evaluate(e=>getComputedStyle(e).textAlign),layout==='rtl'?'left':'right','Adapter reproduces the iOS native swap');
        assert.equal(await page.getByTestId('arabic-fixture').evaluate(e=>getComputedStyle(e).textAlign),alignment??'right');
        assert.equal(await page.getByTestId('arabic-fixture').evaluate(e=>getComputedStyle(e).direction),'rtl');
        for(const id of ['nepali-fixture','roman-fixture'])assert.equal(await page.getByTestId(id).evaluate(e=>getComputedStyle(e).direction),'ltr');
      }
      for(const lang of ['ja','en','ar']){
        await page.evaluate(lang=>window.boot(lang,true,{name:'SettingsTab'},1),lang);
        const label=lang==='ar'?'العربية':lang==='en'?'English':'日本語';
        await page.getByRole('button',{name:label+' ▾',exact:true}).click();
        const options=page.getByRole('dialog').locator('button > div > [data-native-text]');
        assert(await options.count()>=4);
        for(const el of await options.all())assert.equal(await el.evaluate(e=>getComputedStyle(e).textAlign),lang==='ar'?'right':'left',lang+' language labels share one alignment');
      }
      let checked=0;
      for(const[width,scale]of[[390,1],[320,1.2]]){
        await page.setViewportSize({width,height:844});
        for(const route of [{name:'HomeTab'},{name:'Theme',params:{mode:'grammar',composition:true,guidesOnHome:true}},{name:'Theme',params:{mode:'conversation',composition:true,guidesOnHome:true}},{name:'Theme',params:{mode:'listening',guidesOnHome:true}},{name:'GrammarLibrary'},{name:'SettingsTab'},{name:'LettersSounds'},{name:'VocabCategory',params:{fromHome:true}},{name:'NepaliDictionary'}]){
          await page.evaluate(({route,scale})=>window.boot('ar',true,route,scale),{route,scale});
          checked+=await audit(route.name+'/'+width);
          if(['SettingsTab','GrammarLibrary'].includes(route.name))await page.screenshot({path:path.join(work,'previews',route.name+'-alignment-'+width+'.png')});
        }
        for(let themeId=1;themeId<=36;themeId++){
          await page.evaluate(({themeId,scale})=>window.boot('ar',true,{name:'GrammarGuide',params:{themeId,title:'الموضوع '+themeId}},scale),{themeId,scale});
          for(const label of ['القواعد الأساسية','الصيغ والمفردات','التدريبات','استراحة']){
            await page.getByRole('tab',{name:label,exact:true}).click();
            // Open collapsible forms so nested bold and mixed Nepali/Arabic text are checked too.
            while(await page.locator('button[aria-expanded="false"]').count())await page.locator('button[aria-expanded="false"]').first().click();
            checked+=await audit('lesson '+themeId+'/'+label+'/'+width);
            if(themeId===1&&label==='القواعد الأساسية')await page.screenshot({path:path.join(work,'previews','lesson-alignment-'+width+'.png')});
          }
        }
      }
      assert.deepEqual(errors,[]);console.log('PASS iOS Fabric alignment model: '+checked+' Arabic text blocks across 36 lessons/all four sections, theme lists, home, settings, letters, vocabulary and dictionary at 320/390px. Device confirmation remains separate.');return;
    }
    if(arabicDictionary){
      for(const width of [320,390])for(const scale of [1,1.2]){
        await page.setViewportSize({width,height:844});
        await page.evaluate(scale=>window.boot('ar',true,{name:'NepaliDictionary'},scale),scale);
        const coverage=await page.evaluate(()=>{
          const entries=window.data.NEPALI_DICTIONARY.entries;
          return {count:entries.length,missing:entries.flatMap(e=>[...e.senses,e.note,...e.examples].filter(Boolean)).filter(v=>!/[\u0620-\u064a]/.test(v.ar??'')).length};
        });
        assert.deepEqual(coverage,{count:2089,missing:0});
        assert.equal(await page.getByTestId('dictionary-search').evaluate(e=>getComputedStyle(e).direction),'rtl');
        for(const [query,expected] of [['मर्नु','يموت'],['फाल्नु','يرمي'],['लाग्नु','يشعر'],['जाम','مربّى'],['गर्छु','يفعل'],['ghar','بيت']]){
          await page.getByTestId('dictionary-search').fill(query);
          assert.equal(await page.getByTestId('dictionary-search').evaluate(e=>getComputedStyle(e).direction),'ltr');
          assert((await page.getByTestId('dictionary-clear').boundingBox()).x<(await page.getByTestId('dictionary-search').boundingBox()).x);
          const entry=page.locator('[data-testid^="dictionary-entry-"]').first();await entry.click();
          const content=await page.getByTestId('dictionary-detail').innerText();assert(content.includes(expected),`${query}: ${content}`);
          const glyphs=await entry.boundingBox(),word=await page.locator('[data-testid^="dictionary-word-"]').first().boundingBox();
          assert(glyphs.x<word.x,'Arabic entry disclosure stays on the left');
          if(await page.locator('[data-testid^="dictionary-word-"]').first().count()){
            await page.locator('[data-testid^="dictionary-word-"]').first().click();await page.waitForTimeout(50);
            assert.equal(await page.evaluate(()=>window.activeAudio.size),1);
          }
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),`${query}/${width}/${scale}`);
          if(['लाग्नु','जाम'].includes(query))await page.screenshot({path:path.join(work,`previews/dictionary-ar-${query}-${width}-${scale}.png`)});
        }
        for(const [plain,variant]of[['مرض','مَــرَض'],['امن','آمن']]){
          await page.getByTestId('dictionary-search').fill(plain);
          const ids=await page.locator('[data-testid^="dictionary-entry-"]').evaluateAll(es=>es.map(e=>e.dataset.testid));assert(ids.length>0);
          await page.getByTestId('dictionary-search').fill(variant);
          assert.deepEqual(await page.locator('[data-testid^="dictionary-entry-"]').evaluateAll(es=>es.map(e=>e.dataset.testid)),ids);
          assert.equal(await page.getByTestId('dictionary-search').evaluate(e=>getComputedStyle(e).direction),'rtl');
          assert.equal(await page.getByTestId('dictionary-search').inputValue(),variant,'Search text is never rewritten');
          assert.equal(await page.evaluate(()=>window.activeAudio.size),0);
        }
        await page.getByTestId('dictionary-search').fill('zzzz-no-match');
        assert.equal(await page.locator('[data-testid^="dictionary-entry-"]').count(),0);
        await page.getByTestId('dictionary-clear').click();
        await page.getByTestId('dictionary-filters').click();await page.getByTestId('dictionary-category-11').click();
        const expected=await page.evaluate(()=>window.data.NEPALI_DICTIONARY.entries.filter(e=>e.sources.some(s=>s.startsWith('11:'))).length);
        assert.equal(await page.locator('[data-testid^="dictionary-entry-"]').count(),expected);
        await page.getByTestId('study-back').click();assert.equal(await page.evaluate(()=>window.route.name),'MainTabs');
      }
      assert.deepEqual(errors,[]);console.log('PASS Arabic release dictionary: all 2089 entries fully translated, Arabic/Nepali/romanized and conjugated search, Arabic normalization, mixed-script input alignment, left disclosure, audio cleanup, categories and back at 320/390px normal/large text.');return;
    }
    if(arabicModes){
      for(const [width,scale]of[[390,1],[320,1.4]]){
        await page.setViewportSize({width,height:844});
        await page.evaluate(scale=>window.boot('ar',true,{name:'HomeTab'},scale),scale);
        assert(/[\u0620-\u064a]/.test(await page.getByTestId('home-content-grid').innerText()));
        assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
        await page.screenshot({path:path.join(work,`previews/home-ar-${width}.png`)});
        await page.evaluate(()=>{window.testEntitlement={isPro:true,accessKind:'launch-free',freeThemes:5,restore:()=>{}};window.navigate('SettingsTab');});
        assert((await page.locator('body').innerText()).includes('العربية'));
        assert.equal(await page.getByText('فحوص التطوير',{exact:true}).count(),0);
        for(let n=0;n<6;n++)await page.getByTestId('settings-version').click();
        assert.equal(await page.getByText('فحوص التطوير',{exact:true}).count(),0);
        await page.getByTestId('settings-version').click();await page.getByText('فحوص التطوير',{exact:true}).waitFor();
        await page.getByRole('button',{name:'تشغيل',exact:true}).click();
        assert.equal(await page.evaluate(()=>window.alerts.at(-1)[0]),'نافذة التقييم الأصلية غير متاحة');
        assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
        await page.screenshot({path:path.join(work,`previews/settings-ar-${width}.png`)});
        for(const source of ['grammar','conversation']){
          await page.evaluate(({scale})=>window.boot('ar',true,{name:'Theme',params:{mode:'listening',guidesOnHome:true}},scale),{scale});
          assert.deepEqual(await page.locator('[data-testid^="listen-source-"]').evaluateAll(es=>es.map(e=>e.dataset.testid)),['listen-source-conversation','listen-source-grammar']);
          await page.getByTestId('listen-source-'+source).click();if(source==='conversation')await page.getByTestId('theme-level-3').click();
          await page.getByTestId('theme-1').click();
          await page.getByText('استماع متواصل',{exact:true}).waitFor();
          assert((await page.locator('body').innerText()).replace(/[\u2066-\u2069]/g,'').includes('AR · العربية'));
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
          await page.screenshot({path:path.join(work,`previews/listening-ar-${source}-${width}.png`)});
          const controls=page.locator('button');await controls.nth(0).click();await controls.nth(1).click();await controls.nth(2).click();
          assert.deepEqual(await page.evaluate(()=>window.events.filter(e=>['listenGo','listenToggle'].includes(e[0]))),[['listenGo',-1],['listenToggle'],['listenGo',1]]);
          assert.equal(await page.evaluate(()=>window.events.find(e=>e[0]==='listenStart')[1].source??'conversation'),source);
        }
      }
      assert.deepEqual(errors,[]);console.log('PASS Arabic home, settings hidden developer controls, grammar/conversation listening UI and playback delegation at 320/390px. Native audio is not simulated as device proof.');return;
    }
    if(arabicFoundation){
      for(const width of [320,390])for(const scale of [1,1.2]){
        await page.setViewportSize({width,height:844});
        await page.evaluate(scale=>window.boot('ar',true,{name:'GrammarLibrary'},scale),scale);
        await page.getByTestId('study-back').waitFor();
        assert.equal((await page.getByTestId('study-back').innerText()).trim(),'›');
        assert((await page.getByTestId('study-back').boundingBox()).x>width/2);
        await page.getByTestId('study-back').click();
        assert.equal(await page.evaluate(()=>window.route.name),'MainTabs');
        for(const route of [{name:'SettingsMain'},{name:'LettersSounds'},{name:'VocabCategory',params:{fromHome:true}}]){
          await page.evaluate(({route,scale})=>window.boot('ar',true,route,scale),{route,scale});
          await page.waitForTimeout(80);
          assert(/[\u0620-\u064a]/.test(await page.locator('body').innerText()));
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),route.name);
          await page.screenshot({path:path.join(work,`previews/${route.name}-ar-${width}-${scale}.png`)});
        }
        await page.evaluate(scale=>window.boot('ar',true,{name:'LettersSounds'},scale),scale);
        for(const category of ['start','vowels','combinations','conjuncts','marks','numbers']){
          await page.getByTestId('letters-category-'+category).click();
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),`Arabic letters ${category}/${width}/${scale}`);
          if(category==='combinations'){
            const first=await page.getByTestId('letters-consonant-क').boundingBox(),second=await page.getByTestId('letters-consonant-ख').boundingBox();
            assert(second.x>first.x,'Nepali alphabet order stays left-to-right');
          }
          await page.screenshot({path:path.join(work,`previews/letters-ar-${category}-${width}-${scale}.png`)});
          await page.getByTestId('letters-library').click();
        }
        for(let themeId=1;themeId<=36;themeId++){
          await page.evaluate(({scale,themeId})=>window.boot('ar',true,{name:'GrammarGuide',params:{themeId,title:'الموضوع '+themeId}},scale),{scale,themeId});
          for(const label of ['القواعد الأساسية','الصيغ والمفردات','استراحة']){
          await page.getByRole('tab',{name:label,exact:true}).click();
          while(await page.locator('button[aria-expanded="false"]').count())await page.locator('button[aria-expanded="false"]').first().click();
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),`Arabic reader ${label}/${width}/${scale}`);
          if([1,15,23,29,35].includes(themeId))await page.screenshot({path:path.join(work,`previews/reader-ar-${themeId}-${label}-${width}-${scale}.png`)});
          }
          await page.getByRole('tab',{name:'التدريبات',exact:true}).click();
          for(const stage of [2,3,4]){
            await page.getByTestId('practice-start-'+stage).click();await page.getByTestId('free-mode-'+stage).waitFor();
            assert(/[\u0620-\u064a]/.test(await page.locator('body').innerText()),`Arabic practice ${themeId}/${stage}`);
            assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),`Arabic practice ${themeId}/${stage}/${width}/${scale} overflow`);
            const before=await page.evaluate(()=>window.route.params.studySession.items[0].exerciseId);
            await page.getByTestId('free-model').click();
            if([1,21,29,35].includes(themeId))await page.screenshot({path:path.join(work,`previews/practice-ar-${themeId}-${stage}-${width}-${scale}.png`)});
            await page.getByTestId('free-next').click();await page.getByTestId('free-mode-'+stage).waitFor();
            assert.notEqual(await page.evaluate(()=>window.route.params.studySession.items[0].exerciseId),before);
            await page.getByTestId('study-back').click();await page.getByRole('tab',{name:'التدريبات',exact:true}).click();
          }
        }
        await page.evaluate(scale=>window.boot('ar',true,{name:'Theme',params:{mode:'grammar',puzzleOnly:true,guidesOnHome:true}},scale),scale);
        await page.getByTestId('theme-1').click();await page.getByTestId('free-bank').waitFor();
        const question=await page.evaluate(()=>{const s=window.route.params.studySession;return require('freePractice').freePracticeQuestion(window.data,s.items[0],s.choiceSeed);});
        for(let i=0;i<question.answerWords.length;i++)await page.getByTestId('free-token-word-'+i).click();
        await page.getByTestId('free-feedback').waitFor();
        const tiles=await page.locator('[data-testid^="free-remove-"]').evaluateAll(es=>es.map(e=>({x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y})));
        for(let i=1;i<tiles.length;i++)if(Math.abs(tiles[i].y-tiles[i-1].y)<2)assert(tiles[i].x>tiles[i-1].x,'Nepali puzzle stays left-to-right inside Arabic UI');
        assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
        await page.screenshot({path:path.join(work,`previews/puzzle-ar-${width}-${scale}.png`)});
        for(let category=1;category<=30;category++)for(const direction of ['ne2ja','ja2ne']){
          await page.evaluate(({category,direction,scale})=>window.boot('ar',true,{name:'Flashcard',params:{categoryId:category,direction}},scale),{category,direction,scale});
          await page.getByTestId('vocab-quiz-prompt').waitFor();
          assert.equal(await page.locator('[data-testid^="vocab-option-"]').count(),4);
          const target=page.getByTestId(direction==='ne2ja'?'vocab-option-0':'vocab-quiz-word');
          assert(/[\u0620-\u064a]/.test(await target.innerText()));
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
          await page.getByTestId('vocab-quiz-reveal').click();await page.getByTestId('vocab-quiz-next').click();
        }
        await page.screenshot({path:path.join(work,`previews/word-quiz-ar-${width}-${scale}.png`)});
        for(const mode of ['grammar','conversation']){
          await page.evaluate(({mode,scale})=>window.boot('ar',true,{name:'Practice',params:{mode,themeId:1,levelId:1}},scale),{mode,scale});
          assert(/[\u0620-\u064a]/.test(await page.locator('body').innerText()));
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
          await page.screenshot({path:path.join(work,`previews/composition-ar-${mode}-${width}-${scale}.png`)});
        }
      }
      assert.deepEqual(errors,[]);
      console.log('PASS Arabic release: real Text wrapper, right-side back/return, settings, all six letter categories, all 36 lesson readers and three practice modes, LTR Nepali alphabet and puzzle inside RTL UI, 30 vocabulary categories x both directions, grammar/conversation composition, 320/390px at normal/large text.');
      return;
    }
    if(process.argv.includes('--korean-modes')){
      for(const [width,scale]of[[390,1],[320,1.4]]){
        await page.setViewportSize({width,height:844});
        await page.evaluate(scale=>window.boot('ko',true,{name:'LettersSounds'},scale),scale);
        await page.screenshot({path:path.join(work,`previews/letters-ko-${width}.png`)});
        for(const id of ['start','vowels','combinations','conjuncts','marks','numbers']){
          await page.getByTestId('letters-category-'+id).click();
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),`Korean letters ${id}/${width}`);
          await page.getByTestId('letters-library').click();
        }
        await page.evaluate(scale=>window.boot('ko',true,{name:'NepaliDictionary'},scale),scale);
        for(const query of ['집','죽다','버리다','ghar','गर्छु']){
          await page.getByTestId('dictionary-search').fill(query);
          const result=page.locator('[data-testid^="dictionary-entry-"]').first();await result.click();
          assert(/[가-힣]/.test(await page.getByTestId('dictionary-detail').innerText()));
          await page.locator('[data-testid^="dictionary-word-"]').first().click();await page.waitForTimeout(50);
          assert.equal(await page.evaluate(()=>window.activeAudio.size),1);
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
        }
        await page.screenshot({path:path.join(work,`previews/dictionary-ko-${width}.png`)});
        for(let category=1;category<=30;category++)for(const direction of ['ne2ja','ja2ne']){
          await page.evaluate(({category,direction,scale})=>window.boot('ko',true,{name:'Flashcard',params:{categoryId:category,direction}},scale),{category,direction,scale});
          await page.getByTestId('vocab-quiz-prompt').waitFor();assert.equal(await page.locator('[data-testid^="vocab-option-"]').count(),4);
          assert(/[가-힣]/.test(direction==='ne2ja'?await page.getByTestId('vocab-option-0').innerText():await page.getByTestId('vocab-quiz-word').innerText()));
          await page.getByTestId('vocab-quiz-reveal').click();await page.getByTestId('vocab-quiz-next').click();await page.getByTestId('vocab-quiz-prompt').waitFor();
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
        }
        for(const mode of ['grammar','conversation']){
          await page.evaluate(({mode,scale})=>window.boot('ko',true,{name:'Practice',params:{mode,themeId:1,levelId:1}},scale),{mode,scale});
          assert(/[가-힣]/.test(await page.locator('body').innerText()));
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
          await page.screenshot({path:path.join(work,`previews/composition-ko-${mode}-${width}.png`)});
        }
      }
      assert.deepEqual(errors,[]);console.log('PASS Korean: all six letters categories, dictionary search/audio, 30 vocabulary themes × both directions, grammar/conversation composition at 320/390px.');return;
    }
    if(process.argv.includes('--korean-ui')){
      for(const [width,scale]of[[390,1],[320,1.4]]){
        await page.setViewportSize({width,height:844});
        await page.evaluate(scale=>window.boot('ko',true,{name:'HomeTab'},scale),scale);
        for(const label of ['문자와 소리','문법','단어','사전'])assert((await page.getByTestId('home-content-grid').innerText()).includes(label),label);
        await page.getByTestId('home-letters').click();
        for(const label of ['시작하기','모음','자음＋모음','결합 문자','기호','숫자'])assert((await page.locator('body').innerText()).includes(label));
        assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
        await page.screenshot({path:path.join(work,`previews/letters-library-ko-${width}.png`)});
        await page.evaluate(()=>{window.testEntitlement={isPro:true,accessKind:'launch-free',freeThemes:5,restore:()=>{}};window.navigate('SettingsTab');});
        const body=await page.locator('body').innerText();
        for(const label of ['모국어','한국어','네팔어 반복 횟수','무료 이용권 보유'])assert(body.includes(label),label);
        assert(!body.includes('開発確認'));assert(!body.includes('개발 확인'));
        for(let n=0;n<6;n++)await page.getByTestId('settings-version').click();assert.equal(await page.getByText('개발 확인',{exact:true}).count(),0);
        await page.getByTestId('settings-version').click();await page.getByText('개발 확인',{exact:true}).waitFor();
        await page.getByRole('button',{name:'실행',exact:true}).click();assert.equal(await page.evaluate(()=>window.alerts.at(-1)[0]),'기본 평가 창을 표시할 수 없어요');
        assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
        await page.screenshot({path:path.join(work,`previews/settings-ko-${width}.png`)});
        // Real Korean lessons: every theme, every reading section and all three practice modes.
        await page.evaluate(scale=>window.boot('ko',true,{name:'GrammarLibrary'},scale),scale);
        const themes=await page.evaluate(()=>window.data.GRAMMAR_THEMES);
        for(const theme of themes){
          await page.getByTestId('grammar-lesson-'+theme.id).click();
          for(const part of ['기본 규칙','활용·어휘','잠깐 쉬어가기']){
            await page.getByRole('tab',{name:part,exact:true}).click();
            while(await page.locator('button[aria-expanded="false"]').count())await page.locator('button[aria-expanded="false"]').first().click();
            assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),`Korean ${theme.id}/${part}/${width} overflow`);
            if(theme.id===1&&part==='기본 규칙')await page.screenshot({path:path.join(work,`previews/grammar-ko-${width}.png`)});
          }
          await page.getByRole('tab',{name:'연습 문제',exact:true}).click();
          for(const stage of [2,3,4]){
            await page.getByTestId('practice-start-'+stage).click();await page.getByTestId('free-mode-'+stage).waitFor();
            assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),`Korean practice ${theme.id}/${stage}/${width} overflow`);
            const before=await page.evaluate(()=>window.route.params.studySession.items[0].exerciseId);
            await page.getByTestId('free-model').click();await page.getByTestId('free-next').click();await page.getByTestId('free-mode-'+stage).waitFor();
            assert.notEqual(await page.evaluate(()=>window.route.params.studySession.items[0].exerciseId),before);
            await page.getByTestId('study-back').click();await page.getByRole('tab',{name:'연습 문제',exact:true}).click();
          }
          await page.getByRole('button',{name:'학습 자료 닫기',exact:true}).click();
        }
        console.log(`PASS Korean ${width}: all 36 lesson readers and 3 practice modes with actual Korean data.`);
      }
      assert.deepEqual(errors,[]);console.log('PASS Korean UI with real Korean course: home labels, six letters categories, settings and hidden development checks at 320/390px.');return;
    }
    if(process.argv.includes('--home-grid')){
      const routes={'home-letters':'LettersSounds','home-grammar-lessons':'GrammarLibrary','home-vocabulary':'VocabCategory','home-dictionary':'NepaliDictionary'};
      for(const lang of ['ja','en'])for(const [width,scale]of[[390,1],[320,1.4]]){
        await page.setViewportSize({width,height:844});await page.evaluate(({lang,scale})=>window.boot(lang,true,{name:'HomeTab'},scale),{lang,scale});
        const grid=page.getByTestId('home-content-grid');
        assert.equal(await grid.getByTestId('home-similar-sounds').count(),1);
        const boxes=[];for(const id of Object.keys(routes))boxes.push(await page.getByTestId(id).boundingBox());
        assert.equal(boxes[0].y,boxes[1].y);assert.equal(boxes[2].y,boxes[3].y);assert(boxes[2].y>boxes[0].y);
        assert(boxes[1].x>=boxes[0].x+boxes[0].width);for(const b of boxes)assert(b.width>=44&&b.height>=44);
        for(const id of Object.keys(routes))assert.equal(await page.getByTestId(id).locator('span').count(),id==='home-letters'?2:1,'Title and icon only');
        const body=await page.locator('body').innerText();assert(body.includes('Small steps')&&body.includes('strength.'));
        for(const old of ['今日の5文','今日の一歩','開く→','教材を開く','単語を学ぶ','言葉を調べる'])assert(!body.includes(old),old);
        assert(await page.getByTestId('home-motto').locator('span').evaluateAll(es=>es.every(e=>e.getClientRects().length===1)),'Motto lines never split inside a word');
        assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
        assert(await grid.evaluate(e=>[...e.querySelectorAll('span')].every(s=>s.scrollWidth<=s.clientWidth+2)),'Titles fit their tiles');
        await grid.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(work,`previews/home-grid-${lang}-${width}.png`)});
        await page.getByTestId('home-motto').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(work,`previews/home-motto-${lang}-${width}.png`)});
        for(const[id,route]of Object.entries(routes)){
          await page.getByTestId(id).click();assert.equal(await page.evaluate(()=>window.route.name),route);
          await page.getByTestId('study-back').click();assert.equal(await page.evaluate(()=>window.route.name),'HomeTab');
        }
        assert.deepEqual(errors,[]);
      }
      console.log('PASS home: compact 2×2 layout, JA/EN at 320/390px and large fonts, four live routes/back, no footer copy or horizontal overflow.');return;
    }
    if(process.argv.includes('--nepali-dictionary')){
      const by=id=>page.getByTestId(id);
      for(const lang of ['ja','en'])for(const width of [320,390]){
        await page.setViewportSize({width,height:844});await page.evaluate(l=>window.boot(l,true,{name:'HomeTab'},1.2),lang);
        await by('home-dictionary').click();await by('dictionary-search').waitFor();
        assert.equal(await page.evaluate(()=>window.route.name),'NepaliDictionary');
        for(const [q,meaning] of [['ghar',lang==='en'?'house':'家'],['家',lang==='en'?'house':'家'],['house',lang==='en'?'house':'家'],['गर्छु',lang==='en'?'do':'する'],['死ぬ',lang==='en'?'die':'死ぬ'],['捨てる',lang==='en'?'discard':'捨てる'],['मर्‍यो',lang==='en'?'die':'死ぬ']]){
          await by('dictionary-search').fill(q);await page.waitForTimeout(80);
          const result=page.locator('[data-testid^="dictionary-entry-"]').first();
          const word=page.locator('[data-testid^="dictionary-word-"]').first();
          await word.click();
          await page.waitForFunction(()=>window.activeAudio.size===1);
          assert.equal(await by('dictionary-detail').count(),0,'Pronunciation keeps the entry collapsed');
          const before=await page.evaluate(()=>window.events.filter(e=>e[0]==='audio').length);
          await result.click();await by('dictionary-detail').waitFor();
          assert((await by('dictionary-detail').innerText()).includes(meaning));
          assert.equal(await page.evaluate(()=>window.events.filter(e=>e[0]==='audio').length),before,'Disclosure does not replay');
          await word.click();
          await page.waitForFunction(n=>window.events.filter(e=>e[0]==='audio').length===n+1,before);
          await by('dictionary-search').fill('zzzz-no-match');await page.waitForTimeout(80);
          assert.equal(await page.evaluate(()=>window.activeAudio.size),0);
          await page.getByText(lang==='en'?'No matching word yet':'一致することばがありません',{exact:true}).waitFor();
        }
        await by('dictionary-clear').click();await by('dictionary-filters').click();await by('dictionary-category-11').click();const expected=await page.evaluate(()=>window.data.NEPALI_DICTIONARY.entries.filter(e=>e.sources.some(s=>s.startsWith('11:'))).length);assert((await by('dictionary-count').innerText()).startsWith(String(expected)));
        await by('dictionary-filters').click();await by('dictionary-category-0').click();await by('dictionary-search').fill('लाग्नु');await page.locator('[data-testid^="dictionary-entry-"]').first().click();
        await page.screenshot({path:path.join(work,`previews/dictionary-${lang}-${width}.png`)});
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await by('dictionary-search').fill('हुनु');await page.locator('[data-testid^="dictionary-entry-"]').first().click();
        const lesson=by('dictionary-detail').getByRole('button').filter({hasText:/→/}).first();await lesson.click();assert.equal(await page.evaluate(()=>window.route.name),'GrammarGuide');
        await page.evaluate(()=>{window.navigate('NepaliDictionary');});await by('study-back').click();
        assert.notEqual(await page.evaluate(()=>window.route.name),'NepaliDictionary');assert.deepEqual(errors,[]);
      }
      console.log('PASS dictionary UI: home entry, four-script search, details, audio start/stop, no results, category counts, lesson links and back; JA/EN at 320/390px.');return;
    }
    if(process.argv.includes('--settings-gate')){
      const by=id=>page.getByTestId(id);
      for(const lang of ['ja','en'])for(const width of [320,390]){
        await page.setViewportSize({width,height:844});await page.evaluate(l=>{window.devAvailable=true;window.testEntitlement={isPro:true,accessKind:'launch-free',freeThemes:5,restore:()=>{}};return window.boot(l,true,{name:'SettingsTab'},1.25);},lang);
        const en=lang==='en',title=en?'Development checks':'開発確認',launch=en?'Launch':'起動',show=en?'Show':'表示';
        const body=await page.locator('body').innerText(),copy=strings[lang].settings;
        assert.equal(body.split(copy.rateApp).length-1,1);assert(body.indexOf(copy.rateApp)>body.indexOf(copy.restore));assert(await page.evaluate(copy=>{const spans=[...document.querySelectorAll('span')],rating=spans.find(e=>e.textContent===copy.rateApp),lang=spans.find(e=>e.textContent===copy.sectionLang);return !!(rating.compareDocumentPosition(lang)&Node.DOCUMENT_POSITION_FOLLOWING);},copy));
        assert.equal(await page.getByText(title,{exact:true}).count(),0);
        for(let n=0;n<6;n++)await by('settings-version').click();assert.equal(await page.getByText(title,{exact:true}).count(),0);
        await by('settings-version').click();await page.getByText(title,{exact:true}).waitFor();
        await page.evaluate(()=>{window.alerts=[];window.links=[];window.devCalls=[];});
        await page.getByRole('button',{name:launch,exact:true}).click();assert.deepEqual(await page.evaluate(()=>window.devCalls),['review']);assert.equal(await page.evaluate(()=>window.links.length),0);
        assert.equal(await page.evaluate(()=>window.alerts.length),1);await page.evaluate(()=>window.alerts[0][2].at(-1).onPress());assert((await page.evaluate(()=>window.links[0])).endsWith('id6771720689?action=write-review'));
        await page.getByRole('button',{name:show,exact:true}).click();assert.deepEqual(await page.evaluate(()=>window.devCalls),['review','request']);
        assert((await page.getByRole('button',{name:launch,exact:true}).boundingBox()).height>=44);
        await page.screenshot({path:path.join(work,`previews/settings-${lang}-${width}-unlocked.png`)});
        await page.evaluate(()=>{for(const end of window.focusEnds)end?.();});await page.getByText(title,{exact:true}).waitFor({state:'detached'});
        // A new focus starts hidden even when the tab itself stayed mounted.
        for(let n=0;n<6;n++)await by('settings-version').click();assert.equal(await page.getByText(title,{exact:true}).count(),0);
        await page.waitForTimeout(3100);await by('settings-version').click();assert.equal(await page.getByText(title,{exact:true}).count(),0,'Slow taps reset the count');
        await page.evaluate(()=>window.navigate('HomeTab'));await page.evaluate(()=>window.navigate('SettingsTab'));assert.equal(await page.getByText(title,{exact:true}).count(),0);
        assert.deepEqual(errors,[]);
      }
      await page.evaluate(()=>{window.devAvailable=false;window.testEntitlement={isPro:true,freeThemes:Infinity};return window.boot('en',true,{name:'SettingsTab'});});
      for(let n=0;n<7;n++)await by('settings-version').click();assert.equal(await page.getByText('Development checks',{exact:true}).count(),0);
      const text=await page.locator('body').innerText();assert(text.indexOf(strings.en.settings.rateApp)>text.indexOf(strings.en.settings.sectionAbout));
      console.log('PASS settings: ja/en×320/390 large text, hidden in all builds, seven fast taps only, timeout reset, re-hide on blur without unmount, review/request actions and explicit fallback, normal rating placement, other apps hidden.');return;
    }
    if(process.argv.includes('--vocabulary-quiz')){
      const by=id=>page.getByTestId(id),options=()=>page.locator('[data-testid^="vocab-option-"]');
      const correctIndex=async(category,direction)=>{
        const prompt=await by('vocab-quiz-word').innerText();
        const answers=await page.evaluate(({category,direction,prompt})=>window.data.getWords(category).filter(w=>(direction==='ne2ja'?w.ne:w.ja)===prompt).map(w=>direction==='ne2ja'?w.ja:w.ne),{category,direction,prompt});
        const labels=await options().evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')));const indices=labels.flatMap((x,i)=>answers.includes(x)?[i]:[]);assert.equal(indices.length,1,'Only one displayed choice matches the prompt');return indices[0];
      };
      for(const lang of ['ja','en']){
        const en=lang==='en';await page.setViewportSize({width:390,height:844});
        for(let category=1;category<=30;category++)for(const direction of ['ne2ja','ja2ne']){
          await page.evaluate(({lang,category,direction})=>{window.testEntitlement={isPro:true,freeThemes:Infinity};return window.boot(lang,true,{name:'Flashcard',params:{categoryId:category,direction}});},{lang,category,direction});
          await by('vocab-quiz-prompt').waitFor();assert.equal(await options().count(),4);assert.equal(await page.locator('[data-testid^="vocab-direction-"]').count(),0,'Directions belong on the theme screen');
          const correct=await correctIndex(category,direction);await by('vocab-option-'+correct).click();await by('vocab-quiz-feedback').waitFor();
          await page.waitForFunction(()=>window.activeAudio.size===1);
          await by('vocab-quiz-listen').click();await page.waitForFunction(()=>window.events.filter(e=>e[0]==='audio').length===2);
          assert((await by('vocab-quiz-count').innerText()).includes('1'));assert((await by('vocab-quiz-score').innerText()).includes('1'));
          assert(await options().evaluateAll(es=>es.every(e=>e.disabled)));
          await by('vocab-quiz-next').click();assert.equal(await by('vocab-quiz-feedback').count(),0);assert.equal(await options().count(),4);
          assert.deepEqual(errors,[]);
        }
        await page.evaluate(l=>window.boot(l,true,{name:'Flashcard',params:{categoryId:1,direction:'ne2ja'}}),lang);
        const correct=await correctIndex(1,'ne2ja');await by('vocab-option-'+((correct+1)%4)).click();
        assert((await by('vocab-quiz-score').innerText()).includes('0'));assert((await by('vocab-quiz-count').innerText()).includes('1'));
        await by('vocab-quiz-next').click();const answer=await correctIndex(1,'ne2ja');
        await page.evaluate(index=>{const b=document.querySelector('[data-testid="vocab-option-'+index+'"]');b.click();b.click();},answer);
        assert((await by('vocab-quiz-score').innerText()).includes('1'));assert((await by('vocab-quiz-count').innerText()).includes('2'),'Rapid double taps are counted once');
        await page.evaluate(()=>{const b=document.querySelector('[data-testid="vocab-quiz-next"]');b.click();b.click();});assert.equal(await by('vocab-quiz-feedback').count(),0);
        for(const [width,height,scale]of[[390,844,1],[320,568,1.4],[844,390,1]])for(const direction of ['ne2ja','ja2ne']){
          await page.setViewportSize({width,height});await page.evaluate(({lang,direction,scale})=>window.boot(lang,true,{name:'Flashcard',params:{categoryId:1,direction}},scale),{lang,direction,scale});
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),'Quiz does not overflow horizontally');
          const controls=await options().all();for(const b of controls){const box=await b.boundingBox();assert(box.width>=44&&box.height>=44);}
          if(width===390)await page.screenshot({path:path.join(work,`previews/vocabulary-${lang}-${direction}.png`)});
          await by('vocab-quiz-reveal').click();await by('vocab-quiz-next').scrollIntoViewIfNeeded();const next=await by('vocab-quiz-next').boundingBox();assert(next.height>=44);assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
          if(width===390&&direction==='ne2ja')await page.screenshot({path:path.join(work,`previews/vocabulary-${lang}-answer.png`)});
        }
        await page.evaluate(l=>window.boot(l,true,{name:'SettingsTab'}),lang);assert.equal(await page.getByText(strings[lang].settings.autoFlip,{exact:true}).count(),0);assert.equal(await page.getByText(strings[lang].settings.shuffle,{exact:true}).count(),0,'Obsolete card-only settings are removed');
        assert.deepEqual(errors,[]);console.log(`PASS ${lang}: 30 themes × both quiz directions, four options, correct/wrong/reveal/next, theme-level direction selection, double taps, responsive layouts and card-setting removal.`);
      }
      await page.evaluate(async()=>{await window.boot('ja',true,{name:'Flashcard',params:{categoryId:6,direction:'ne2ja'}});window.testEntitlement={isPro:false,freeThemes:5};window.redraw();});await by('vocab-quiz-back').waitFor();assert.equal(await by('vocab-quiz-prompt').count(),0);
      await page.evaluate(async()=>{window.testEntitlement={isPro:true,freeThemes:Infinity};await window.boot('ja',true,{name:'Flashcard',params:{categoryId:1,direction:'ne2ja'}});window.data={...window.data,WORDS:{}};window.redraw();});await by('vocab-quiz-back').waitFor();assert.equal(await options().count(),0,'Missing data never invents options');
      await page.evaluate(async()=>{await window.boot('en',true,{name:'Flashcard',params:{categoryId:1,direction:'ne2ja'}});window.data={...window.data,vocabularyQuiz:false};window.redraw();});await page.getByText(/tap to/i).first().waitFor();assert.equal(await by('vocab-quiz-prompt').count(),0,'Other apps keep their existing cards');
      assert.deepEqual(errors,[]);console.log('PASS entitlement guard, safe empty state and legacy opt-out.');return;
    }
    if(process.argv.includes('--conversation-puzzles')){
      for(const lang of ['ja','en']){
        await page.setViewportSize({width:390,height:844});
        for(const level of [1,2,3])for(let theme=1;theme<=30;theme++){
          await page.evaluate(l=>window.boot(l,true,{name:'Theme',params:{mode:'grammar',puzzleOnly:true,guidesOnHome:true}}),lang);
          assert.deepEqual(await page.locator('[data-testid^="puzzle-"]').evaluateAll(es=>es.map(e=>e.dataset.testid)),['puzzle-conversation','puzzle-grammar']);
          await page.getByTestId('puzzle-conversation').click();await page.getByTestId('theme-level-'+level).click();
          assert.equal(await page.locator('[data-testid^="theme-"]:not([data-testid^="theme-level-"])').count(),30);
          await page.getByTestId('theme-'+theme).click();await page.getByTestId('free-bank').waitFor();
          const ref=await page.evaluate(()=>window.route.params.studySession.items[0]);assert.equal(ref.mode,'conversation');assert.equal(ref.themeId,theme);assert.equal(ref.levelId,level);
          const q=await page.evaluate(()=>{const s=window.route.params.studySession;return require('freePractice').freePracticeQuestion(window.data,s.items[0],s.choiceSeed);});
          assert.equal(q.puzzleTokens.length,q.answerWords.length+2);assert.equal(await page.locator('[data-testid^="free-mode-"]').count(),0);
          await page.getByTestId('free-model').click();await page.getByTestId('free-next').click();await page.getByTestId('free-bank').waitFor();
          const next=await page.evaluate(()=>window.route.params.studySession);assert.equal(next.items[0].mode,'conversation');assert.equal(next.items[0].levelId,level);assert.notEqual(next.items[0].index,ref.index);assert.equal(next.freePractice.answered,1);
          await page.getByTestId('study-back').click();assert.equal(await page.getByTestId('puzzle-conversation').getAttribute('aria-selected'),'true');assert.equal(await page.getByTestId('theme-level-'+level).getAttribute('aria-selected'),'true');
        }
        await page.evaluate(l=>window.boot(l,false),lang);await openSavedPractice();await page.getByTestId('free-bank').waitFor();assert.equal(await page.evaluate(()=>window.route.params.studySession.items[0].mode),'conversation');
        const question=await page.evaluate(()=>{const s=window.route.params.studySession;return require('freePractice').freePracticeQuestion(window.data,s.items[0],s.choiceSeed);});
        await page.getByTestId('free-token-extra-0').click();for(let i=1;i<question.answerWords.length;i++)await page.getByTestId('free-token-word-'+i).click();assert.equal(await page.getByTestId('free-feedback').count(),0);
        await page.getByTestId('free-remove-0').click();await page.getByTestId('free-token-word-0').click();
        // The board still supports correction and drag; solve in model order after reset.
        while(await page.locator('[data-testid^="free-remove-"]').count())await page.getByTestId('free-remove-0').click();
        for(let i=0;i<question.answerWords.length;i++)await page.getByTestId('free-token-word-'+i).click();await page.getByTestId('free-feedback').waitFor();
        for(const source of ['grammar','conversation']){
          await page.evaluate(l=>window.boot(l,true,{name:'Theme',params:{mode:'listening',guidesOnHome:true}}),lang);
          assert.deepEqual(await page.locator('[data-testid^="listen-source-"]').evaluateAll(es=>es.map(e=>e.dataset.testid)),['listen-source-conversation','listen-source-grammar']);
          assert.equal(await page.getByTestId('listen-source-conversation').getAttribute('aria-selected'),'true');
          await page.getByTestId('listen-source-'+source).click();if(source==='conversation')await page.getByTestId('theme-level-3').click();
          await page.getByTestId('theme-1').click();assert.equal(await page.evaluate(()=>window.route.name),'Listening');assert.equal(await page.evaluate(()=>window.route.params.source??'conversation'),source);if(source==='conversation')assert.equal(await page.evaluate(()=>window.route.params.levelId),3);
        }
        for(const [width,scale]of[[390,1],[320,1.4]]){
          await page.setViewportSize({width,height:844});await page.evaluate(({lang,scale})=>window.boot(lang,true,{name:'Theme',params:{mode:'conversation',puzzleOnly:true,guidesOnHome:true,levelId:3}},scale),{lang,scale});
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));await page.screenshot({path:path.join(work,`previews/conversation-puzzle-themes-${lang}-${width}.png`)});
          await page.getByTestId('theme-1').click();await page.getByTestId('free-bank').waitFor();assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));await page.screenshot({path:path.join(work,`previews/conversation-puzzle-${lang}-${width}.png`)});
        }
        await page.evaluate(l=>window.boot(l,true),lang);assert.equal(await page.getByTestId('home-settings').count(),0);
        assert.deepEqual(errors,[]);console.log(`PASS ${lang}: 30 conversation puzzle themes × 3 levels, distractors/reveal/next/back/resume/solve, conversation-left listening routes and 320/390 layouts.`);
      }
      return;
    }
    if(process.argv.includes('--navigation-tabs')){
      const app=source('聞いて話せるネパール語/expo-app/App.tsx'),shell=source('packages/shared/src/AppShell.tsx');
      assert(app.includes("tabs={['home', 'puzzle', 'listening', 'composition', 'settings']}"));
      assert(shell.includes('CompositionStack.Screen name="Practice"'));assert(shell.includes('PuzzleStack.Screen name="Practice"'));
      for(const lang of ['ja','en']){
        await page.setViewportSize({width:390,height:844});
        for(let theme=1;theme<=36;theme++){
          await page.evaluate(l=>window.boot(l,true,{name:'Theme',params:{mode:'grammar',puzzleOnly:true,guidesOnHome:true}}),lang);
          assert.equal(await page.locator('[data-testid^="theme-"]:not([data-testid^="theme-level-"])').count(),36);
          await page.getByTestId('theme-'+theme).click();await page.getByTestId('free-bank').waitFor();
          assert.equal(await page.locator('[data-testid^="free-mode-"]').count(),0);
          assert.equal(await page.evaluate(()=>window.route.params.studySession.freePractice.puzzleOnly),true);
          const question=await page.evaluate(()=>{const s=window.route.params.studySession;return require('freePractice').freePracticeQuestion(window.data,s.items[0],s.choiceSeed);});
          assert(question.puzzleTokens.length>question.answerWords.length,'Puzzles include distractors');
          for(let i=0;i<question.answerWords.length;i++)await page.getByTestId('free-token-word-'+i).click();
          await page.getByTestId('free-feedback').waitFor();await page.getByTestId('free-next').click();await page.getByTestId('free-bank').waitFor();
          assert.equal(await page.evaluate(()=>window.route.params.studySession.freePractice.answered),1);
          assert.equal(await page.evaluate(()=>window.route.params.studySession.freePractice.puzzleOnly),true);
          assert.equal(await page.locator('[data-testid^="free-mode-"]').count(),0);
          await page.getByTestId('study-back').click();assert.equal(await page.evaluate(()=>window.route.name),'Theme');
        }
        await page.evaluate(l=>window.boot(l,false),lang);await openSavedPractice();await page.getByTestId('free-bank').waitFor();assert.equal(await page.locator('[data-testid^="free-mode-"]').count(),0,'Puzzle-only mode survives saved resume');
        for(const mode of ['grammar','conversation']){
          await page.evaluate(l=>window.boot(l,true,{name:'Theme',params:{mode:'grammar',composition:true,guidesOnHome:true}}),lang);
          await page.getByTestId('composition-'+mode).click();assert.equal(await page.getByTestId('composition-'+mode).getAttribute('aria-selected'),'true');
          assert.equal(await page.locator('[data-testid^="theme-"]:not([data-testid^="theme-level-"])').count(),mode==='grammar'?36:30);
          await page.screenshot({path:path.join(work,`previews/composition-${lang}-${mode}.png`)});
          await page.getByTestId('theme-1').click();assert.equal(await page.evaluate(()=>window.route.name),'Practice');assert.equal(await page.evaluate(()=>window.route.params.mode??'conversation'),mode);
          await page.getByTestId('study-back').click();await page.getByTestId('composition-'+mode).waitFor();assert.equal(await page.getByTestId('composition-'+mode).getAttribute('aria-selected'),'true');
        }
        for(const width of [320,390]){
          await page.setViewportSize({width,height:844});await page.evaluate(l=>window.boot(l,true,{name:'Theme',params:{mode:'grammar',puzzleOnly:true,guidesOnHome:true}},1.4),lang);
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
          if(width===390)await page.screenshot({path:path.join(work,`previews/puzzle-themes-${lang}.png`)});
          await page.getByTestId('theme-1').click();await page.getByTestId('free-bank').waitFor();assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
          if(width===390)await page.screenshot({path:path.join(work,`previews/puzzle-${lang}.png`)});
        }
        assert.deepEqual(errors,[]);console.log(`PASS ${lang}: 36 puzzle themes, distractors, solve/next/back, puzzle-only saved resume, grammar/conversation composition routes and responsive layouts.`);
      }
      return;
    }
    if(process.argv.includes('--home-vocabulary')){
      const app=source('聞いて話せるネパール語/expo-app/App.tsx'),shell=source('packages/shared/src/AppShell.tsx');
      assert(app.includes("tabs={['home', 'puzzle', 'listening', 'composition', 'settings']}"));
      for(const route of ['VocabCategory','VocabDirection','Flashcard','PosterAudio'])assert(shell.includes('name="'+route+'"'));
      for(const lang of ['ja','en']){
        await page.setViewportSize({width:390,height:844});await page.evaluate(l=>window.boot(l,true),lang);
        const ids=await page.locator('[data-testid^="home-"]').evaluateAll(es=>es.map(e=>e.dataset.testid));assert.equal(ids.indexOf('home-vocabulary'),ids.indexOf('home-grammar-lessons')+1);
        await page.getByTestId('home-vocabulary').click();assert.equal(await page.evaluate(()=>window.route.name),'VocabCategory');
        await page.getByTestId('vocab-library-intro').waitFor();
        assert.equal(await page.locator('img').count(),0);
        await page.getByTestId('vocab-direction-ja2ne').click();assert.equal(await page.getByTestId('vocab-direction-ja2ne').getAttribute('aria-selected'),'true');
        const directionBox=await page.getByTestId('vocab-direction-ja2ne').boundingBox(),descriptionBox=await page.getByTestId('vocab-theme-description').boundingBox();assert(directionBox.y>=descriptionBox.y+descriptionBox.height);
        await page.screenshot({path:path.join(work,`previews/vocabulary-themes-${lang}.png`)});
        const cat=await page.evaluate(()=>window.data.CONTENT_NAMES?.categories?.[1]??window.data.WORD_CATEGORIES[0].name);await page.getByText(cat,{exact:true}).first().click();
        assert.equal(await page.evaluate(()=>window.route.name),'Flashcard');assert.equal(await page.evaluate(()=>window.route.params.direction),'ja2ne');assert.equal(await page.getByTestId('vocab-quiz-prompt').count(),1);assert.equal(await page.locator('[data-testid^="vocab-option-"]').count(),4);
        await page.getByTestId('study-back').click();assert.equal(await page.evaluate(()=>window.route.name),'VocabCategory');assert.equal(await page.getByTestId('vocab-direction-ja2ne').getAttribute('aria-selected'),'true');await page.getByTestId('study-back').click();await page.getByTestId('home-vocabulary').waitFor();
        await page.screenshot({path:path.join(work,`previews/home-${lang}.png`)});
        assert.equal(await page.getByTestId('home-settings').count(),0);await page.evaluate(()=>window.navigate('SettingsTab'));assert.equal(await page.evaluate(()=>window.route.name),'SettingsTab');
        await page.evaluate(l=>window.boot(l,false,{name:'VocabCategory'}),lang);assert.equal(await page.getByTestId('vocab-direction-ja2ne').getAttribute('aria-selected'),'true','Direction survives restart');
        for(const width of [320,390]){await page.setViewportSize({width,height:844});await page.evaluate(l=>window.boot(l,false,{name:'VocabCategory'},1.4),lang);for(const direction of ['ne2ja','ja2ne']){const box=await page.getByTestId('vocab-direction-'+direction).boundingBox();assert(box.width>=44&&box.height>=44);}assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));}
        await page.evaluate(()=>{window.data={...window.data,vocabularyQuiz:false};window.redraw();});assert.equal(await page.locator('[data-testid^="vocab-direction-"]').count(),0,'Legacy apps do not receive quiz controls');
        await page.evaluate(()=>window.navigate('Theme',{mode:'listening'}));assert((await page.locator('body').innerText()).includes(strings[lang].themeScreen.headerListen));
        if(strings[lang].nav.listening!==strings[lang].themeScreen.modeTitleListen)assert.equal(await page.getByText(strings[lang].themeScreen.modeTitleListen,{exact:true}).count(),0);
        assert.deepEqual(errors,[]);
      }
      console.log('PASS home vocabulary below lessons, real category/quiz/back routes, persisted directions above themes, bottom Settings route, bilingual listening introduction.');return;
    }
    if(process.argv.includes('--legacy-free-resume')){
      for(const lang of ['ja','en'])for(const position of [0,5,10]){
        await page.evaluate(({lang,position})=>{const old=require('practicePool').createPracticeSession(require('learning').emptyStudyState(),window.data.LEARNING_PATH,1,require('practicePool').seededRandom(7));old.session.position=position;old.session.answered=old.session.items.slice(0,position).map((r,i)=>require('practicePool').practiceTaskKey(old.session,r,i));old.state.resume={item:old.session.items[position],session:old.session};localStorage.setItem('test-study',JSON.stringify(old.state));return window.boot(lang,false);},{lang,position});
        await openSavedPractice();
        const old=await page.evaluate(()=>window.route.params.studySession),stage=old.questionStages[position];
        assert.equal(await page.getByTestId('free-mode-'+stage).getAttribute('aria-selected'),'true');
        assert.equal(await page.getByTestId('free-count').textContent(),lang==='en'?`${position} practised`:`${position}問取り組んだ`);
        await page.getByTestId('free-model').click();await page.getByTestId('free-next').click();
        await page.waitForFunction(n=>window.route.params.studySession.freePractice?.answered===n,position+1);
        const upgraded=await page.evaluate(()=>JSON.parse(localStorage.getItem('test-study')));assert.equal(upgraded.resume.session.items.length,1);assert.equal(upgraded.resume.session.freePractice.stage,stage);
        assert(upgraded.ratings['exercise:'+old.items[position].exerciseId]);
      }
      assert.deepEqual(errors,[]);console.log('PASS JA/EN: old fixed-set resumes at form, meaning and puzzle positions enter free practice; next atomically saves the compact session.');return;
    }
    if(process.argv.includes('--free-practice')){
      const by=id=>page.getByTestId(id),session=()=>page.evaluate(()=>window.route.params.studySession);
      for(const lang of ['ja','en']){
        const en=lang==='en',b=name=>page.getByRole('button',{name,exact:true});
        await page.setViewportSize({width:390,height:844});await page.evaluate(l=>window.boot(l,true),lang);
        const steps=await page.evaluate(()=>window.data.LEARNING_PATH.steps);
        const open=async step=>{await page.evaluate(({themeId,title})=>window.navigate('GrammarGuide',{themeId,title}),{themeId:step.guideThemeId,title:step.title});await page.getByRole('tab',{name:en?'Practice':'練習問題',exact:true}).click();};
        const next=async()=>{const old=await session();await by('free-next').click();await page.waitForFunction(n=>window.route.params.studySession.freePractice.answered===n,old.freePractice.answered+1);assert.equal((await session()).items.length,1);};
        for(const step of steps){
          await open(step);assert.equal(await page.locator('[data-testid^="practice-start-"]').count(),3);
          if(step.guideThemeId===1)await page.screenshot({path:path.join(work,`previews/practice-${lang}-choose.png`)});
          for(const mode of [2,3,4]){
            await by('practice-start-'+mode).click();await by('free-mode-'+mode).waitFor();
            const s=await session(),e=await page.evaluate(id=>window.data.LEARNING_PATH.exercises[id],s.items[0].exerciseId);
            assert.equal(s.freePractice.stage,mode);assert.equal(s.freePractice.answered,0);assert.equal(s.items.length,1);
            assert.equal(await by('free-mode-'+mode).getAttribute('aria-selected'),'true');assert.equal(await page.getByRole('tab').count(),3);
            if(mode===2||mode===3){
              const wrong=mode===2?e.selection.options.find(o=>o.form!==e.selection.answer):e.meaningChoices.find(t=>t!==e.jp);
              await b(mode===2?wrong.form+' · '+wrong.roman:wrong).click();assert.equal(await by('free-next').count(),0);
              const correct=mode===2?e.selection.options.find(o=>o.form===e.selection.answer):e.jp;
              if(step.guideThemeId===1)await page.screenshot({path:path.join(work,`previews/practice-${lang}-${mode}.png`)});
              await b(mode===2?correct.form+' · '+correct.roman:correct).click();
            }else{
              assert.equal(await by('free-bank').getByRole('button').count(),e.words.length+2);
              if(step.guideThemeId===1)await page.screenshot({path:path.join(work,`previews/practice-${lang}-puzzle.png`)});
              await page.locator('[data-testid^="free-token-extra-"]').first().click();
              for(let i=1;i<e.words.length;i++)await by('free-token-word-'+i).click();
              assert.equal(await by('free-next').count(),0);
              assert((await page.locator('body').textContent()).includes(en?'Try replacing a word.':'語句を入れ替えてみよう。'));
              await by('free-remove-0').click();assert.equal(await by('free-check').count(),0);
              assert.equal(await by('free-reset').count(),0);while(await by('free-remove-0').count())await by('free-remove-0').click();
              for(let i=0;i<e.words.length;i++)await by('free-token-word-'+i).click();
              await by('free-feedback').waitFor();
            }
            await by('free-feedback').waitFor();
            if(step.guideThemeId===1&&mode===2){
              const saved=await page.evaluate(()=>localStorage.getItem('test-study'));
              await page.evaluate(()=>window.failStorage=true);await by('free-next').click();await page.getByText(en?'Could not save. Your question is still here; please try again.':'保存できませんでした。今の問題を残しています。もう一度お試しください。',{exact:true}).waitFor();
              assert.equal(await page.evaluate(()=>localStorage.getItem('test-study')),saved);assert.deepEqual(await session(),s);await page.evaluate(()=>window.failStorage=false);
            }
            await next();assert.notEqual((await session()).items[0].exerciseId,s.items[0].exerciseId);
            await b(en?'Back':'戻る').click();assert.equal(await page.evaluate(()=>window.route.name),'GrammarGuide');await page.getByRole('tab',{name:en?'Practice':'練習問題',exact:true}).click();
          }
          await b(en?'Close lesson':'教材を閉じる').click();
        }
        // Stay in one type for more than both the old five-question cap and a full pool.
        await page.evaluate(l=>window.boot(l,true),lang);await open(steps[0]);await by('practice-start-2').click();const seen=[];
        for(let i=0;i<25;i++){
          const s=await session();seen.push(s.items[0].exerciseId);await by('free-model').click();
          assert.equal(await by('free-audio').count(),0);
          await next();assert.equal((await session()).freePractice.answered,i+1);assert.equal(await page.evaluate(()=>window.stack.length),2);assert.equal(await page.evaluate(()=>window.activeAudio.size),0);
        }
        assert.equal(new Set(seen.slice(0,20)).size,20);assert.notEqual(seen[19],seen[20]);
        const before=await session();await by('free-mode-4').click();await by('free-bank').waitFor();assert.equal((await session()).freePractice.answered,25);
        assert.equal(await by('free-hint').count(),0);assert.equal(await by('free-hints').count(),0);assert.equal(await by('free-puzzle-intro').count(),1);
        const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('test-study'))),resumed=await session();
        await page.evaluate(l=>window.boot(l,false),lang);await openSavedPractice();assert.deepEqual(await session(),resumed);assert.equal(await by('free-puzzle-intro').count(),0);
        assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('test-study')).practicePools),saved.practicePools);
        // Rapid Next cannot count twice; changing mode does not count an abandoned question.
        await by('free-model').click();await by('free-next').evaluate(el=>{el.click();el.click();});await page.waitForFunction(()=>window.route.params.studySession.freePractice.answered===26);
        await by('free-mode-3').click();await by('free-mode-3').waitFor();assert.equal((await session()).freePractice.answered,26);
        for(const[width,height,scale]of[[390,844,1],[320,568,1.4]]){
          await page.setViewportSize({width,height});const params=await page.evaluate(()=>window.route.params);await page.evaluate(({lang,scale,params})=>window.boot(lang,false,{name:'Practice',params},scale),{lang,scale,params});
          for(const mode of [2,3,4]){
            await by('free-mode-'+mode).click();await page.waitForFunction(m=>window.route.params.studySession.freePractice.stage===m,mode);
            assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),`${lang} ${width} mode ${mode} overflow`);
            const buttons=await page.locator('button').evaluateAll(els=>els.map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height));assert(buttons.every(r=>r.height>=43),'44px minimum touch target');
            if(width===320&&mode===4)await page.screenshot({path:path.join(work,`previews/practice-${lang}-compact.png`)});
          }
        }
        assert.deepEqual(errors,[]);console.log(`PASS ${lang}: all 36 themes × 3 direct modes, incorrect forms/meanings/puzzle extras, undo, 25 continuous questions, switching, resume, double tap, save failure, audio cleanup and compact/large text layouts.`);
      }
      assert.deepEqual(errors,[]);return;
    }
    if(process.argv.includes('--puzzle-gestures')){
      const by=id=>page.getByTestId(id);
      const drag=async(source,target,fixed=false)=>{const before=await source.boundingBox();await source.scrollIntoViewIfNeeded();const box=await source.boundingBox();if(!fixed)target={x:target.x+box.x-before.x,y:target.y+box.y-before.y};await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.waitForTimeout(230);await page.mouse.move(target.x,target.y,{steps:12});await page.mouse.up();};
      for(const lang of ['ja','en']){
        const en=lang==='en';await page.setViewportSize({width:390,height:844});await page.evaluate(l=>window.boot(l,true),lang);
        await page.evaluate(()=>window.navigate('GrammarGuide',{themeId:1,title:window.data.LEARNING_PATH.steps[0].title}));await page.getByRole('tab',{name:en?'Practice':'練習問題',exact:true}).click();await by('practice-start-4').click();
        assert.equal(await by('free-puzzle-intro').count(),1);assert.equal(await by('free-hint').count(),0);assert.equal(await by('free-reset').count(),0);assert.equal(await by('free-check').count(),0);
        const ex=await page.evaluate(()=>window.data.LEARNING_PATH.exercises[window.route.params.studySession.items[0].exerciseId]);
        const labels=()=>page.locator('[data-testid^="free-remove-"]').allTextContents();
        await by('free-answer').scrollIntoViewIfNeeded();let a=await by('free-answer').boundingBox();
        await drag(by('free-token-word-1'),{x:a.x+a.width/2,y:a.y+a.height-20});assert.deepEqual(await labels(),[ex.words[1].text]);
        await by('free-token-word-0').click();assert.deepEqual(await labels(),[ex.words[1].text,ex.words[0].text]);
        a=await by('free-answer').boundingBox();await drag(by('free-token-word-2'),{x:a.x+a.width-15,y:a.y+a.height-16});
        assert.equal(await by('free-next').count(),0);assert.deepEqual(await labels(),[ex.words[1].text,ex.words[0].text,ex.words[2].text]);
        // Returning a selected card to the bank removes just that card.
        const bank=await by('free-bank').boundingBox();await drag(by('free-remove-0'),{x:bank.x+bank.width-5,y:bank.y+bank.height-5});assert.deepEqual(await labels(),[ex.words[0].text,ex.words[2].text]);
        // Dropping outside either area leaves the answer alone.
        await drag(by('free-token-word-1'),{x:5,y:90},true);assert.deepEqual(await labels(),[ex.words[0].text,ex.words[2].text]);await by('puzzle-drag-preview').waitFor({state:'detached'});
        const second=await by('free-remove-1').boundingBox();await drag(by('free-token-word-1'),{x:second.x+2,y:second.y+second.height/2});await by('free-feedback').waitFor();
        await by('free-next').click();await by('free-bank').waitFor();assert.equal(await by('free-puzzle-intro').count(),0);
        // A direct reorder of an existing card is also supported.
        const e=await page.evaluate(()=>window.data.LEARNING_PATH.exercises[window.route.params.studySession.items[0].exerciseId]);
        await by('free-token-word-1').click();await by('free-token-word-0').click();
        const first=await by('free-remove-0').boundingBox();await drag(by('free-remove-1'),{x:first.x+1,y:first.y+first.height/2});assert.deepEqual(await labels(),[e.words[0].text,e.words[1].text]);
        await page.screenshot({path:path.join(work,`previews/puzzle-${lang}-direct-cards.png`)});
        await page.evaluate(l=>window.boot(l,false),lang);await openSavedPractice();assert.equal(await by('free-puzzle-intro').count(),0);
        assert.deepEqual(errors,[]);console.log(`PASS ${lang}: real PanResponder handlers through pointer adapter, bank insertion, reorder, return to bank, cancelled outside drop, automatic judgement and one-time intro across restart.`);
      }
      return;
    }
    if(['--letters-only','--conjuncts','--letters-navigation'].some(f=>process.argv.includes(f))){
      const by=id=>page.getByTestId(id);
      const play=async(id,url)=>{const before=await page.evaluate(()=>window.events.filter(e=>e[0]==='audio').length);await by(id).click();await page.waitForFunction(({before,url})=>window.events.filter(e=>e[0]==='audio').length===before+1&&window.events.filter(e=>e[0]==='audio').at(-1)[1].uri===url,{before,url});assert.equal(await page.evaluate(()=>window.activeAudio.size),1);};
      const checkWord=async sample=>{
        assert.equal(await by('letters-play-word-0').count(),sample.examples?.length?1:0,'One natural example is visible without disclosure');
        assert.equal(await by('letters-play-word-1').count(),0);
        if(sample.examples?.length){assert((await by('letters-example-words').innerText()).includes(sample.examples[0].ne));await play('letters-play-word-0',sample.examples[0].audio.url);}
      };
      for(const lang of ['ja','en']){
        const en=lang==='en';await page.setViewportSize({width:390,height:844});await page.evaluate(l=>window.boot(l,true,{name:'LettersSounds'}),lang);
        const original=await page.evaluate(()=>JSON.stringify(window.data.LETTERS_SOUNDS));
        const letters=await page.evaluate(l=>require('letterPresentation').prepareLetterPresentation(window.data.LETTERS_SOUNDS,l==='en'),lang);
        assert.deepEqual(letters.sections.map(s=>s.id),['start','vowels','combinations','conjuncts','marks','numbers']);
        assert.equal(letters.combinations.length,33);assert.equal(letters.conjunctCombinations.length,30);
        assert.deepEqual(letters.combinations.filter(r=>r.samples[0].audio).map(r=>r.samples[0].ne),['क्','स्']);
        const raw=JSON.parse(original);for(let i=0;i<33;i++)assert.deepEqual(letters.combinations[i].samples.slice(1).map(s=>s.audio),raw.combinations[i].samples.map(s=>s.audio));
        for(let i=0;i<30;i++)assert.deepEqual(letters.conjunctCombinations[i].samples.map(s=>s.audio),raw.conjunctCombinations[i].samples.map(s=>s.audio));
        assert.equal(letters.combinations.find(r=>r.consonant==='ज').samples[0].examples?.some(w=>w.ne==='ज्ञान')??false,false);
        assert.equal(letters.combinations[0].samples[1].examples?.some(w=>w.ne==='किताब')??false,false);
        assert.equal(await page.locator('[data-testid^="letters-category-"]').count(),6);
        await page.screenshot({path:path.join(work,`previews/letters-${lang}-library.png`),fullPage:true});
        const saved=await page.evaluate(()=>localStorage.getItem('test-study'));
        await by('letters-category-start').click();assert.equal(await by('letters-play-ka-aa').count(),0);assert.equal(await by('letters-play-house').count(),0);
        for(const section of letters.sections){
          await page.getByRole('heading',{name:section.title,exact:true}).waitFor();
          assert(await by('letters-section-navigation').evaluate(el=>el===el.parentElement.lastElementChild));
          await by('letters-next-section').click();assert.equal(await page.evaluate(()=>window.activeAudio.size),0);
        }
        await by('letters-category-numbers').click();
        for(const section of [...letters.sections].reverse()){await page.getByRole('heading',{name:section.title,exact:true}).waitFor();await by('letters-prev-section').click();}
        assert.equal(await page.evaluate(()=>localStorage.getItem('test-study')),saved);
        for(const section of letters.sections.filter(s=>!['combinations','conjuncts'].includes(s.id))){
          await by('letters-category-'+section.id).click();
          assert.equal(await by('letters-sound-chart').getByRole('button').count(),section.id==='numbers'?100:section.samples.length);
          for(const sample of section.samples){
            if(sample.audio)await play('letters-play-'+sample.id,sample.audio.url);else await by('letters-symbol-'+sample.id).click();
            await checkWord(sample);
          }
          await by('letters-library').click();assert.equal(await page.evaluate(()=>window.activeAudio.size),0);
        }
        for(const category of ['combinations','conjuncts']){
          await by('letters-category-'+category).click();
          const rows=category==='combinations'?letters.combinations:letters.conjunctCombinations;
          for(const row of rows){
            const selector=category==='combinations'?'letters-consonant-'+row.consonant
              :'letters-conjunct-'+letters.sections.find(s=>s.id==='conjuncts').samples.find(s=>s.ne===row.consonant).id;
            await by(selector).click();
            assert.equal(await page.evaluate(()=>window.activeAudio.size),0);
            assert.equal(await by('letters-sound-chart').getByRole('button').count(),category==='combinations'?12:11);
            if(category==='conjuncts')assert.equal(await by('letters-play-word-0').count(),1,'Each conjunct starts at a form with a natural word');
            for(const sample of row.samples){
              if(sample.audio)await play('letters-play-'+sample.id,sample.audio.url);
              else{await by('letters-symbol-'+sample.id).click();assert.equal(await page.evaluate(()=>window.activeAudio.size),0);assert.equal(await by('letters-symbol-'+sample.id).getAttribute('aria-selected'),'true');}
              await checkWord(sample);
            }
          }
          await by('letters-library').click();
        }
        assert.equal(await page.evaluate(()=>JSON.stringify(window.data.LETTERS_SOUNDS)),original,'Presentation does not mutate OTA data');
        for(const [width,height,scale]of[[390,844,1],[320,568,1.4]]){
          await page.setViewportSize({width,height});await page.evaluate(({lang,scale})=>window.boot(lang,false,{name:'LettersSounds'},scale),{lang,scale});
          for(const category of ['start','vowels','combinations','conjuncts','marks','numbers']){
            await by('letters-category-'+category).click();
            assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
            assert.equal(await page.getByText(en?'Reading tips':'読み方を見る',{exact:true}).count(),0);
            for(const tile of await by('letters-sound-chart').getByRole('button').all()){const box=await tile.boundingBox();assert(box.width>=44&&box.height>=44,'44px minimum target');}
            if(width===390&&['combinations','conjuncts'].includes(category)){const last=await by('letters-sound-chart').getByRole('button').last().boundingBox();assert(last.y+last.height<height-68,'All forms fit on standard screen');}
            await page.screenshot({path:path.join(work,`previews/letters-${lang}-${width}-${category}.png`)});
            await by('letters-library').click();
          }
        }
        await by('letters-category-vowels').click();assert.equal(await page.getByRole('button',{name:/確認済|Reviewed|Mark section/}).count(),0);
        assert.equal(await page.getByText(/確認済|sections reviewed|Reviewed/).count(),0);
        const numberSamples=letters.sections.find(s=>s.id==='numbers').samples;assert.equal(numberSamples.length,106);assert.deepEqual(numberSamples.slice(0,101).map(s=>s.value),Array.from({length:101},(_,i)=>i));assert.deepEqual(numberSamples.slice(101).map(s=>s.value),[1000,10000,100000,1000000,10000000]);
        await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('test-study'))??{version:1,introRead:false,ratings:{},completed:{}};s.lettersRead=window.data.LETTERS_SOUNDS.sections.map(s=>s.id);localStorage.setItem('test-study',JSON.stringify(s));});
        await page.evaluate(l=>window.boot(l,false,{name:'HomeTab'}),lang);await by('home-letters').waitFor();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('test-study')).lettersRead.length),raw.sections.length,'Hidden home counters do not erase letter progress');
        console.log(`PASS ${lang}: 6 cards, 106 spoken numbers, no reviewed UI, 6 sections both directions, 33×12 consonant forms, 30×11 conjunct forms, only k/s bare audio, default single examples, all audio routes, immutable source, progress migration and 320px large-text layout.`);
      }
      assert.deepEqual(errors,[]);return;
    }
    if(guideAudio){
      for(const lang of ['ja','en','ko','ar']){
        await page.setViewportSize({width:375,height:812});
        await page.evaluate(l=>window.boot(l,true,{name:'GrammarGuide',params:{themeId:1,title:'1'}}),lang);
        const audit=await page.evaluate(()=>{
          const {guideWithoutReadings}=require('grammarGuideText');
          const {indexGuideAudio,guideAudioRanges}=require('grammarGuideAudio');
          const index=indexGuideAudio(window.data), remaining=[], reachable=new Set();
          for(const [id, blocks] of Object.entries(window.data.GRAMMAR_GUIDE)){
            for(const b of guideWithoutReadings(blocks)){
              if(b.presentation?.role==='reading') remaining.push(id);
              for(const t of [b.text,...(b.headers??[]),...(b.rows??[]).flat()].filter(Boolean)){
                for(const range of guideAudioRanges(t.replace(/\*\*/g,''),index))reachable.add(range.clip.sha256);
                if(/vidyārthī|gharmā|hoinã|sāthīsãga|kattiko|malāī|uhā̃le|(?:^|[^a-z])(?:ī|ā)(?![a-z])/u.test(t)) remaining.push(id+' '+t);
              }
            }
          }
          const exact=guideAudioRanges('म विद्यार्थी हुँ।',index);
          const testIndex=new Map([['घर',1],['घरमा छ',2],['छ',3]]);
          const sample=guideWithoutReadings([{type:'table',headers:['Form and reading','Reading','Meaning'],rows:[['म / ma\nI','ma','I']]},
            {type:'p',text:'म (I) • मलाई (malāī, to me) • पढ्दै छु (I am reading)'}]);
          return {themes:Object.keys(window.data.GRAMMAR_GUIDE).length, remaining, exact, sample,
            unreachable:[...index.keys()].filter(s=>!reachable.has(index.get(s).sha256)),
            missing:['घरहरू','घर','छ','मा','म घरमा छु र ऊ घरमा छ।'].flatMap(s=>guideAudioRanges(s,testIndex)),
            phrase:guideAudioRanges('घरमा छ।',testIndex)};
        });
        assert.equal(audit.themes,36);assert.deepEqual(audit.remaining,[]);assert.deepEqual(audit.unreachable,[]);assert.equal(audit.exact.length,1);
        assert.deepEqual(audit.missing,[]);assert.equal(audit.phrase.length,1);assert.equal(audit.phrase[0].clip,2);
        assert.deepEqual(audit.sample[0].rows,[['म\nI','I']]);assert.equal(audit.sample[1].text,'म (I) • मलाई (to me) • पढ्दै छु (I am reading)');
        const label=strings[lang].practice.playAudio+' · म विद्यार्थी हुँ।';
        const trigger=page.getByRole('button',{name:label,exact:true}).first();
        await trigger.click();await page.waitForFunction(()=>window.events.filter(e=>e[0]==='audio').length===1);
        await trigger.click();await page.waitForFunction(()=>window.events.filter(e=>e[0]==='audio').length===2);
        const expected={uri:audit.exact[0].clip.url};
        assert.deepEqual(await page.evaluate(()=>window.events.filter(e=>e[0]==='audio').map(e=>e[1])),[expected,expected]);
        assert.equal(await page.evaluate(()=>window.activeAudio.size),1);
        await page.getByRole('tab').nth(1).click();assert.equal(await page.evaluate(()=>window.activeAudio.size),0);
        await page.evaluate(()=>window.navigate('GrammarGuide',{themeId:35,title:'35'}));
        await page.getByRole('tab').nth(1).click();
        const conjugation=page.getByRole('button',{name:/लेख्नु.*·/,expanded:false}).first();
        await conjugation.waitFor();
        const hearWord=page.getByRole('button',{name:strings[lang].practice.playAudio+' · लेख्नु',exact:true}).first();
        assert.equal(await hearWord.count(),0);assert.equal(await conjugation.getAttribute('aria-expanded'),'false');
        await conjugation.click();await page.getByRole('button',{name:/लेख्नु.*·/,expanded:true}).first().waitFor();
        await page.evaluate(()=>window.navigate('GrammarGuide',{themeId:5,title:'5'}));
        await page.getByRole('tab').first().click();
        const sentence='म बसबाट जान्छु।', before=await page.evaluate(()=>window.events.filter(e=>e[0]==='audio').length);
        await page.getByRole('button',{name:strings[lang].practice.playAudio+' · '+sentence,exact:true}).first().click();
        await page.waitForFunction(n=>window.events.filter(e=>e[0]==='audio').length===n+1,before);
        assert.deepEqual(await page.evaluate(()=>window.events.filter(e=>e[0]==='audio').at(-1)[1]),{uri:core.grammarGuideAudio[sentence].url});
        console.log('PASS '+lang+': 36 lessons, complete sentence and table replay, no word or conjugation buttons, stops on tab change');
      }
      assert.deepEqual(errors,[]);return;
    }
    if(grammarClarity){
      for(const lang of ['ja','en','ko','ar'])for(const [width,scale]of[[390,1],[320,1.4]]){
        const copy=await page.evaluate(lang=>require('grammarReading').readingCopy(lang),lang);
        await page.setViewportSize({width,height:844});await page.evaluate(({lang,scale})=>window.boot(lang,true,{name:'GrammarLibrary'},scale),{lang,scale});
        const themes=(await page.evaluate(()=>window.data.GRAMMAR_THEMES)).filter(t=>!process.argv.includes('--changed-only')||[4,5,6,7,8,9,12,13,17,19,20,21,22,23,29,33,34,35,36].includes(t.id));
        for(const theme of themes){
          await page.evaluate(({themeId,title})=>window.navigate('GrammarGuide',{themeId,title}),{themeId:theme.id,title:theme.name});
          for(const part of [copy.rules,copy.reference]){
            await page.getByRole('tab',{name:part,exact:true}).click();
            if(part===copy.reference && [35,36].includes(theme.id)){
              for(const [verb,past,progress] of [
                ['लेख्नु','मैले लेखेँ।','म लेख्दै थिएँ।'],['गर्नु','मैले गरेँ।','म गर्दै थिएँ।'],
                ['खानु','मैले खाएँ।','म खाँदै थिएँ।'],['आउनु','म आएँ।','म आउँदै थिएँ।'],['जानु','म गएँ।','म जाँदै थिएँ।'],
              ]){
                const toggle=page.getByRole('button',{name:new RegExp(verb+'[\\u2066-\\u2069]* ·')});
                assert.equal(await toggle.getAttribute('aria-expanded'),'false');
                await toggle.click();
                await page.getByText(theme.id===35?past:progress,{exact:false}).first().waitFor();
                assert.equal(await page.locator('button[aria-expanded="true"]').count(),1);
                await toggle.click();
              }
            }
            const collapsed=page.locator('button[aria-expanded="false"]');
            await collapsed.evaluateAll(buttons=>buttons.forEach(button=>button.click()));
            assert.equal(await collapsed.count(),0);
            if(theme.id===20 && part===copy.rules || [21,22].includes(theme.id) && part===copy.reference){
              for(const form of ['म जान सक्छु।','जानु पर्छ।','जान मिल्छ?','मलाई जान मन छ।']){
                await page.getByText(form,{exact:false}).first().waitFor();
              }
            }
            if(part===copy.rules && theme.id===13)await page.getByText('म भोलि किताब पढ्नेछु।',{exact:true}).first().waitFor();
            if(part===copy.reference && theme.id===35)await page.getByText('म लेख्नेछु।',{exact:false}).first().waitFor();
            assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),`${lang}/${theme.id}/${width}/${part} page overflow`);
            const overflow=await page.evaluate(()=>[...document.querySelectorAll('div,span')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.x>=0&&b.right>innerWidth+2;}).map(e=>e.textContent.slice(0,70)));
            assert.deepEqual(overflow,[],`${lang}/${theme.id}/${width}/${part} text overflow`);
            if(['ja','en'].includes(lang)&&[3,21,23].includes(theme.id)&&part===copy.rules){
              const rule=theme.id===23?(lang==='ja'?'2. 語尾の基本：オ → イ／ア':'2. The ending pattern: ◌ो → ◌ी / ◌ा'):theme.id===21?(lang==='ja'?'4. पर्छ → पर्यो：必要が生じた':'4. पर्छ → पर्यो: a need arose'):(lang==='ja'?'3. मलाई＋感覚＋लाग्नु：誰がどう感じる？':'3. मलाई + sensation + लाग्नु: who feels it?');
              await page.getByRole('heading',{name:rule,exact:true}).scrollIntoViewIfNeeded();
              await page.screenshot({path:path.join(work,`previews/grammar-${lang}-${theme.id}-${width}.png`)});
            }
          }
          await page.getByRole('button',{name:copy.close,exact:true}).click();
        }
        assert.deepEqual(errors,[]);console.log(`PASS grammar ${lang} ${width}: ${themes.length} lessons, rules and expanded references, translated tables, no horizontal text overflow.`);
      }
      return;
    }
    if(process.argv.includes('--lesson-navigation')){
      for(const lang of ['ja','en']){
        const en=lang==='en',by=id=>page.getByTestId(id),b=name=>page.getByRole('button',{name,exact:true});
        await page.setViewportSize({width:390,height:844});await page.evaluate(l=>window.boot(l,true),lang);
        await by('home-grammar-lessons').waitFor();
        assert(await page.evaluate(()=>document.querySelector('[data-testid="home-letters"]').nextElementSibling===document.querySelector('[data-testid="home-grammar-lessons"]')),'Lessons card follows letters in the first grid row');
        await by('home-grammar-lessons').click();assert.equal(await page.evaluate(()=>window.route.name),'GrammarLibrary');
        const themes=await page.evaluate(()=>window.data.GRAMMAR_THEMES);
        assert.equal(await page.locator('[data-testid^="grammar-lesson-"]').count(),themes.length);
        await page.screenshot({path:path.join(work,`previews/grammar-${lang}-library.png`)});
        for(const theme of themes){
          await by('grammar-lesson-'+theme.id).click();assert.equal(await page.evaluate(()=>window.route.name),'GrammarGuide');
          assert.equal(await page.evaluate(()=>window.route.params.themeId),theme.id);
          assert.equal(await page.evaluate(()=>window.route.params.title),theme.name);
          assert.equal(await page.getByRole('tab').count(),3);
          await b(en?'Close lesson':'教材を閉じる').click();assert.equal(await page.evaluate(()=>window.route.name),'GrammarLibrary');
        }
        await b(en?'Back':'戻る').click();assert.equal(await page.evaluate(()=>window.route.name),'HomeTab');
        await page.evaluate(()=>window.navigate('Theme',{mode:'grammar',guidesOnHome:true}));
        assert.equal(await page.getByText(en?'Guide':'教材',{exact:true}).count(),0,'Grammar tab has no lesson controls');
        await by('theme-'+themes[0].id).click();assert.equal(await page.evaluate(()=>window.route.name),'Practice');
        assert.equal(await page.evaluate(()=>window.route.params.mode),'grammar');
        assert.deepEqual(errors,[]);
        await b(en?'Back':'戻る').click();assert.equal(await page.evaluate(()=>window.route.name),'Theme');
        await page.evaluate(()=>{window.testEntitlement={isPro:false,freeThemes:1};});await page.evaluate(l=>window.boot(l,false,{name:'GrammarLibrary'}),lang);
        await by('grammar-lesson-'+themes[1].id).click();assert.equal(await page.evaluate(()=>window.route.name),'Paywall','Original access limits preserved');
        await page.evaluate(()=>{window.testEntitlement=undefined;});
        await page.setViewportSize({width:320,height:568});await page.evaluate(l=>window.boot(l,false,{name:'GrammarLibrary'},1.4),lang);
        assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),'Lesson library narrow/large text overflow');
        console.log(`PASS ${lang}: home card order, all ${themes.length} lessons, three reader tabs, return to library/home, grammar tab examples and access limits.`);
      }
      assert.deepEqual(errors,[]);return;
    }
    if(tabDesigns){
      const by=id=>page.getByTestId(id);
      const masthead=by('tab-masthead');
      const minimal=by('tab-design-minimal');
      const forest=by('tab-design-forest');
      for(const lang of ['ja','en','ko','ar']){
        await page.setViewportSize({width:320,height:690});
        for(const oldDesign of ['classic','blueprint']){
          await page.evaluate(({lang,oldDesign})=>{
            localStorage.setItem('test-settings',JSON.stringify({tabDesign:oldDesign,listenSpeed:1.5}));
            return window.boot(lang,false,{name:'SettingsTab'},1.4);
          },{lang,oldDesign});
          await masthead.waitFor();
          assert.equal(await masthead.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(230, 240, 238)');
          assert.equal(await page.getByRole('radio').count(),2);
          assert.equal(await minimal.getAttribute('aria-checked'),'true');
          assert.deepEqual(await page.waitForFunction(()=>{
            const {tabDesign,listenSpeed}=JSON.parse(localStorage.getItem('test-settings'));
            return tabDesign==='minimal' ? {tabDesign,listenSpeed} : false;
          }).then(result=>result.jsonValue()),{tabDesign:'minimal',listenSpeed:1.5});
        }
        await forest.click();
        assert.equal(await forest.getAttribute('aria-checked'),'true');
        assert.equal(await masthead.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(32, 56, 47)');
        await page.waitForFunction(()=>JSON.parse(localStorage.getItem('test-settings')).tabDesign==='forest');
        await page.evaluate(l=>window.boot(l,false,{name:'SettingsTab'},1.4),lang);
        assert.equal(await forest.getAttribute('aria-checked'),'true');
        await page.evaluate(()=>window.navigate('HomeTab',{}));
        assert.equal(await by('home-masthead').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(32, 56, 47)');
        assert.equal(await by('home-letters').evaluate(el=>getComputedStyle(el).borderColor),'rgb(66, 96, 82)');
        const modes=[
          [{mode:'conversation',puzzleOnly:true,guidesOnHome:true},'puzzle-conversation','rgb(240, 234, 251)'],
          [{mode:'listening',guidesOnHome:true},'listen-source-conversation','rgb(228, 242, 235)'],
          [{mode:'conversation',composition:true,guidesOnHome:true},'composition-conversation','rgb(232, 240, 250)'],
        ];
        const assertSourcePositions=async tab=>{
          const conversation=await by(tab).boundingBox();
          const grammar=await by(tab.replace(/-conversation$/,'-grammar')).boundingBox();
          assert(conversation && grammar && conversation.x+conversation.width<=grammar.x+1,
            `${lang} ${tab}: conversation must be physically left of grammar`);
        };
        for(const [params,tab] of modes){
          await page.evaluate(params=>window.navigate('Theme',params),params);
          await assertSourcePositions(tab);
          assert.equal(await masthead.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(32, 56, 47)');
          assert.equal(await by(tab).getAttribute('aria-selected'),'true');
          assert.equal(await by('theme-level-1').getAttribute('aria-selected'),'true');
          const grammarTab=by(tab.replace(/-conversation$/,'-grammar'));
          await grammarTab.click();
          assert.equal(await grammarTab.getAttribute('aria-selected'),'true');
          assert.equal(await by('theme-level-1').count(),0);
          await by(tab).click();
          assert.equal(await by(tab).getAttribute('aria-selected'),'true');
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
          if(params.puzzleOnly){
            const first=await by('theme-1').innerText();
            assert(!/\d+\s*(?:問|puzzles|개 퍼즐|من تدريبات)/.test(first));
          }
        }
        await page.evaluate(()=>window.navigate('SettingsTab',{}));
        await minimal.click();
        assert.equal(await masthead.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(230, 240, 238)');
        await page.evaluate(()=>window.navigate('HomeTab',{}));
        assert.equal(await by('home-masthead').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(230, 240, 238)');
        for(const [params,tab,color] of modes){
          await page.evaluate(params=>window.navigate('Theme',params),params);
          await assertSourcePositions(tab);
          assert.equal(await masthead.evaluate(el=>getComputedStyle(el).backgroundColor),color);
        }
      }
      assert.deepEqual(errors,[]);
      console.log('PASS: Minimal and Forest in all five tabs, saved selection, legacy preference migration and four locales at 320px.');
      return;
    }
    if(homeNotices){
      const by=id=>page.getByTestId(id);
      const titles={ja:'閉じる',en:'Close',ko:'닫기',ar:'إغلاق'};
      const appearances={
        minimal:{surface:'rgb(255, 255, 255)',line:'rgb(219, 225, 221)',radius:'12px',icon:'rgb(230, 240, 238)',ink:'rgb(32, 45, 44)',unread:'rgb(196, 37, 62)'},
        forest:{surface:'rgb(33, 58, 47)',line:'rgb(66, 96, 82)',radius:'15px',icon:'rgb(49, 76, 62)',ink:'rgb(233, 242, 233)',unread:'rgb(255, 117, 133)'},
      };
      for(const [design,appearance] of Object.entries(appearances))for(const lang of Object.keys(titles)){
        await page.setViewportSize({width:320,height:568});
        await page.evaluate(({lang,design})=>{
          localStorage.clear();
          window.testNotices=[{id:'v-next',title:'Release',body:'Release details',publishedAt:1700000000000}];
          const {emptyStudyState,rateStudy,reviewItems}=require('learning');
          let study=emptyStudyState();
          for(const item of window.data.LEARNING_PATH.steps[0].items.slice(0,5))study=rateStudy(study,item,'again',1);
          if(reviewItems(study,window.data,Date.now()).length!==5)throw Error('Expected five reviews due');
          study.resume={item:window.data.LEARNING_PATH.steps[0].items[0]};
          localStorage.setItem('test-study',JSON.stringify(study));
          localStorage.setItem('test-settings',JSON.stringify({tabDesign:design}));
          return window.boot(lang,false,{name:'HomeTab'},1.4);
        },{lang,design});
        const cards=by('home-content-grid').getByRole('button');
        assert.equal(await cards.count(),6);
        assert.equal(await by('learning-home').getByRole('button').count(),7,'With saved progress, Home shows the six cards and the notice bell');
        const rows=await by('home-content-grid').evaluate(el=>[...el.children].map(row=>[...row.children].map(tile=>tile.getBoundingClientRect().width)));
        assert.equal(rows.length,3);
        for(const widths of rows)assert(widths.length===2&&Math.abs(widths[0]-widths[1])<1,JSON.stringify(rows));
        assert.equal(await by('home-masthead').getByTestId('home-announcements').count(),1);
        const [bell,motto]=await Promise.all([by('home-announcements').boundingBox(),by('home-motto').boundingBox()]);
        assert(bell.x>=motto.x+motto.width&&bell.width>=44&&bell.height>=44);
        assert.equal(await by('home-similar-sounds-badge').innerText(),strings[lang].similarSounds.newBadge);
        await by('home-similar-sounds').click();
        const pairs=await page.locator('[data-testid^="similar-pair-"]').evaluateAll(nodes=>nodes.map(node=>node.dataset.testid.slice('similar-pair-'.length).split('-')));
        assert.deepEqual(pairs,core.similarSounds.groups.flatMap(group=>group.pairs.map(pair=>[pair.first,pair.second])));
        // Normalize the written i/u lengths when checking for a single spoken contrast.
        const plainVowels=word=>word.replaceAll('ी','ि').replaceAll('ू','ु');
        const aspirates=new Map([...'कचटतपगजडदब'].map((letter,i)=>[letter,'खछठथफघझढधभ'[i]]));
        for(const {id:group,title,exampleWord} of core.similarSounds.groups){
          const section=by('sound-group-'+group);
          const heading=await section.getByRole('heading').innerText();
          assert.equal(heading.replace(/[\u2066-\u2069]/g,''),title[lang],`${lang}: ${group}`);
          if(exampleWord){
            const entry=overlays[lang].nepaliDictionary.entries.find(e=>e.ne===exampleWord);
            const before=await page.evaluate(()=>window.events.length);
            await by('similar-sound-'+group+'-'+exampleWord).click();
            await page.waitForFunction(({before,url})=>window.events.slice(before).some(([type,src])=>type==='audio'&&src?.uri===url),{before,url:entry.audio.url});
          }
          if(group!=='breath'&&group!=='breathyVoice')continue;
          const ids=await section.locator('[data-testid^="similar-pair-"]').evaluateAll(nodes=>nodes.map(node=>node.dataset.testid));
          for(const id of ids){
            const [left,right]=id.slice('similar-pair-'.length).split('-').map(plainVowels);
            assert.equal(left.length,right.length);
            const changes=[...left].map((letter,i)=>[letter,right[i]]).filter(([a,b])=>a!==b);
            assert.equal(changes.length,1,id);
            assert.equal(aspirates.get(changes[0][0]),changes[0][1],id);
          }
        }
        for(const pair of (design==='minimal'?pairs:pairs.slice(0,1)))for(const word of pair){
          const isSyllable=core.similarSounds.groups.some(g=>g.pairs.some(p=>p.first===pair[0]&&p.second===pair[1]&&p.source==='syllable'));
          const entry=isSyllable?overlays[lang].lettersSounds.combinations.flatMap(row=>row.samples).find(s=>s.ne===word):overlays[lang].nepaliDictionary.entries.find(e=>e.ne===word);
          assert(entry?.audio?.url);
          assert(isSyllable?entry.roman:entry.senses[0][lang]?.trim(),`Missing reading or ${lang} gloss for ${word}`);
          const previous=await page.evaluate(()=>window.events.length);
          await by('similar-sound-'+pair.join('-')+'-'+word).click();
          await page.waitForFunction(({url,previous})=>window.events.length>previous && window.events.at(-1)?.[0]==='audio' && window.events.at(-1)?.[1]?.uri===url,{url:entry.audio.url,previous});
        }
        await by('study-back').click();
        assert.equal(await page.evaluate(()=>window.activeAudio.size),0);
        for(const card of await cards.all()){
          assert.deepEqual(await card.evaluate(el=>{
            const cardStyle=getComputedStyle(el);
            const icon=getComputedStyle(el.firstElementChild);
            const title=getComputedStyle(el.querySelector('[data-testid$="-title"]'));
            return {surface:cardStyle.backgroundColor,line:cardStyle.borderColor,radius:cardStyle.borderRadius,icon:icon.backgroundColor,ink:title.color};
          }),{surface:appearance.surface,line:appearance.line,radius:appearance.radius,icon:appearance.icon,ink:appearance.ink},`${lang} ${design} ${await card.getAttribute('data-testid')}`);
        }
        const measureHome=()=>by('learning-home').evaluate(el=>{
          const grid=el.querySelector('[data-testid="home-content-grid"]').getBoundingClientRect();
          const image=el.querySelector('[data-testid="home-hero-image"]').getBoundingClientRect();
          const rows=[...el.querySelector('[data-testid="home-content-grid"]').children].map(row=>row.getBoundingClientRect().height);
          return { padding:el.getBoundingClientRect().bottom-grid.bottom, imageHeight:image.height, rows, scrollTop:el.scrollTop };
        });
        const small=await measureHome();
        assert(Math.abs(small.padding-8)<=2,`${lang} compact: ${JSON.stringify(small)}`);
        assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
        await page.setViewportSize({width:390,height:844});
        await page.evaluate(()=>window.redraw());
        await page.waitForFunction(()=>document.querySelector('[data-testid="home-letters"]').getBoundingClientRect().height>=90);
        const tall=await measureHome();
        assert(Math.abs(tall.padding-8)<=2&&tall.imageHeight>=155,`${lang} expanded: ${JSON.stringify(tall)}`);
        await page.setViewportSize({width:320,height:568});
        await page.evaluate(()=>window.redraw());
        await by('home-announcements-unread').waitFor();
        assert.equal(await by('home-announcements-unread').evaluate(el=>getComputedStyle(el).backgroundColor),appearance.unread);
        await by('home-announcements').click();
        assert.equal(await by('home-announcements-unread').count(),1,'Opening the inbox does not mark articles read');
        await by('announcement-v-next').click();
        await page.getByText('Release details',{exact:true}).waitFor();
        await by('home-announcements-unread').waitFor({state:'detached'});
        await page.getByRole('button',{name:titles[lang],exact:true}).click();
        await page.evaluate(l=>window.boot(l,false,{name:'HomeTab'}),lang);
        assert.equal(await by('home-announcements-unread').count(),0);
        await page.evaluate(()=>window.noticeTap('v-next'));
        await page.getByText('Release details',{exact:true}).waitFor();
      }
      assert.deepEqual(errors,[]);
      console.log('PASS: six tiles and the hero bell match Minimal and Forest in four languages. All configured sound pairs and announcement interactions work.');
      return;
    }
    if(process.argv.includes('--home-learning-updates')){
      const by=id=>page.getByTestId(id);
      for(const lang of ['ja','en']){
        await page.setViewportSize({width:320,height:568});
        await page.evaluate(l=>window.boot(l,true,{name:'HomeTab'},1.4),lang);
        await by('home-culture-break').click();
        const stories=by('culture-break-library').locator('[data-testid^="culture-story-"]');
        assert.equal(await stories.count(),10);
        await stories.first().click();
        assert.equal(await stories.first().getAttribute('aria-expanded'),'true');
        await by('study-back').click();
        await by('home-grammar-lessons').click();
        await by('grammar-lesson-1').click();
        assert.deepEqual(await page.getByRole('tab').allTextContents(),lang==='ja'?['基本ルール','活用・語彙','練習問題']:['Core rules','Forms & words','Practice']);
        await page.getByRole('button',{name:lang==='ja'?'教材を閉じる':'Close lesson',exact:true}).click();
        await by('study-back').click();
        await by('home-letters').click();
        await by('letters-category-numbers').click();
        assert.equal(await by('letters-sound-chart').getByRole('button').count(),100);
        assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2));
        const clips=await page.evaluate(()=>window.data.LETTERS_SOUNDS.sections.find(s=>s.id==='numbers').samples.filter(s=>s.value>=1&&s.value<=100).map(s=>s.audio.url));
        await by('letters-number-loop').click();
        for(let i=0;i<=100;i++){
          await page.waitForFunction(count=>window.events.filter(e=>e[0]==='audio').length>=count,i+1);
          assert.equal(await page.evaluate(()=>window.events.filter(e=>e[0]==='audio').at(-1)[1].uri),clips[i%100]);
          if(i<100)await page.evaluate(()=>{window.finishedPlayer=[...window.activeAudio][0];window.redraw();});
        }
        await by('letters-stop').click();
        assert.equal(await page.evaluate(()=>window.activeAudio.size),0);
        await by('letters-number-loop').click();
        await page.waitForFunction(()=>window.activeAudio.size===1);
        await by('letters-play-digit-23').click();
        await page.waitForFunction(uri=>window.events.filter(e=>e[0]==='audio').at(-1)[1].uri===uri,clips[22]);
        await by('study-back').click();
        assert.equal(await page.evaluate(()=>window.activeAudio.size),0);
      }
      assert.deepEqual(errors,[]);
      console.log('PASS: separate culture library, compact numbers, all 100 clips in sequence, wrap, manual interruption and navigation cleanup.');
      return;
    }
    if(process.argv.includes('--reader-only')){
      for(const lang of ['ja','en']){
        const en=lang==='en',labels=en?['Core rules','Forms & words','Practice']:['基本ルール','活用・語彙','練習問題'];
        const b=name=>page.getByRole('button',{name,exact:true}),tab=name=>page.getByRole('tab',{name,exact:true});
        await page.setViewportSize({width:390,height:844});await page.evaluate(l=>window.boot(l,true),lang);
        const steps=await page.evaluate(()=>window.data.LEARNING_PATH.steps);
        for(const step of steps){
          await page.evaluate(({themeId,title})=>window.navigate('GrammarGuide',{themeId,title}),{themeId:step.guideThemeId,title:step.title});
          assert.deepEqual(await page.getByRole('tab').allTextContents(),labels);
          const before=await page.evaluate(()=>localStorage.getItem('test-study'));
          for(const label of labels){
            await tab(label).click();assert.equal(await tab(label).getAttribute('aria-selected'),'true');
            for(const removed of ['View examples & audio →','例題と音声を見る →','Explore forms & words →','活用・語彙を確認 →','3-step practice · 5 questions each →','3ステップ練習・各5問 →'])assert.equal(await b(removed).count(),0);
            assert.equal(await page.locator('[data-testid^="practice-start-"]').count(),label===labels[2]?3:0);
            assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),`${lang} ${step.id} ${label} overflow`);
          }
          assert.equal(await page.evaluate(()=>localStorage.getItem('test-study')),before,'Switching tabs never consumes questions');
          await tab(labels[2]).click();await page.getByTestId('practice-start-2').click();
          const session=await page.evaluate(()=>window.route.params.studySession);assert.equal(session.items.length,1);assert.equal(session.freePractice.stage,2);assert(session.items.every(r=>r.themeId===step.guideThemeId));
          await b(en?'Back':'戻る').click();assert.equal(await page.evaluate(()=>window.route.name),'GrammarGuide');
          await b(en?'Close lesson':'教材を閉じる').click();assert.equal(await page.evaluate(()=>window.route.name),'HomeTab');
        }
        for(const [width,height,scale]of[[390,844,1],[320,568,1.4]]){
          await page.setViewportSize({width,height});await page.evaluate(({lang,scale,title})=>window.boot(lang,false,{name:'GrammarGuide',params:{themeId:1,title}},scale),{lang,scale,title:steps[0].title});
          for(const label of labels){await tab(label).click();assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),`${lang} ${label} ${width} overflow`);if(width===390)await page.screenshot({path:path.join(work,`previews/reader-${lang}-${labels.indexOf(label)}.png`)});}
        }
        console.log('PASS '+lang+': lesson tabs, no footer cross-links, practice launches a continuous question and Back returns, narrow/large-text layouts.');
      }
      assert.deepEqual(errors,[]);return;
    }
    for(const lang of ['ja','en']) {
      const en=lang==='en',b=name=>page.getByRole('button',{name,exact:true}),back=()=>b(en?'Back':'戻る').click();
      const start=en?'Start practice · 15 questions':'練習を始める・15問';
      const openPractice=async()=>{await page.getByRole('tab',{name:en?'Practice':'練習問題',exact:true}).click();await b(start).click();};
      await page.setViewportSize({width:390,height:844});await page.evaluate(l=>window.boot(l,true),lang);
      assert.equal((await page.locator('body').textContent()).includes('はじめての7ステップ'),false);
      await b(en?'Letters & sounds':'文字と音').click();
      const hit=await b(en?'Back':'戻る').boundingBox();assert(hit.width>=48&&hit.height>=48);
      const letters=await page.evaluate(()=>window.data.LETTERS_SOUNDS);
      for(let i=0;i<letters.sections.length;i++) {
        const section=letters.sections[i];await b(`${i+1}. ${section.title}`).click();
        const sound=section.samples.find(s=>s.audio);
        if(sound){await b((en?'Listen: ':'聞く：')+(sound.speech??sound.ne)).click();await page.waitForTimeout(20);}
        await b(en?'Mark as reviewed':'ここまで確認した').click();
      }
      await b(`9. ${letters.sections[8].title}`).count();
      await b(`✓ 9. ${letters.sections[8].title}`).click();
      for(const row of letters.combinations) {await b(row.consonant).click();for(const sample of row.samples)assert.equal(await b((en?'Listen: ':'聞く：')+sample.speech).count(),1);}
      assert(await page.evaluate(()=>window.events.some(e=>e[0]==='audio'&&e[1]?.uri?.includes('/learning-'))));
      await back();assert.equal(await page.evaluate(()=>window.route.name),'HomeTab');
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('test-study')).lettersRead.length),12);
      const steps=await page.evaluate(()=>window.data.LEARNING_PATH.steps),exercises=await page.evaluate(()=>window.data.LEARNING_PATH.exercises);
      const rated=new Set();let firstSession;
      for(let i=0;i<steps.length;i++) {
        const step=steps[i],themeId=step.guideThemeId;
        await page.evaluate(({themeId,title})=>window.navigate('GrammarGuide',{themeId,title}),{themeId,title:step.title});
        assert.equal(await page.getByRole('tab',{name:en?'Examples':'例題',exact:true}).count(),0);
        await openPractice();
        const session=await page.evaluate(()=>window.route.params.studySession);assert.equal(session.items.length,15);if(i===0)firstSession=session;
        for(let j=0;j<15;j++){
          const ref=session.items[j],e=exercises[ref.exerciseId],stage=session.questionStages[j];rated.add(ref.exerciseId);
          if(i===0&&j===1){
            // Reopening a saved session must resume the same set without drawing another five.
            const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('test-study')));
            await page.evaluate(l=>window.boot(l,false),lang);await openSavedPractice();
            const resumed=await page.evaluate(()=>window.route.params.studySession);assert.deepEqual(resumed.items,session.items);assert.equal(resumed.position,1);
            assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('test-study')).practicePools),saved.practicePools);
          }
          if(j===0 || (i===0&&j===1)){
            for(const w of e.words)assert((await page.locator('body').textContent()).includes(w.meaning));
            await b(en?'See the model':'見本へ進む').click();assert((await page.locator('body').textContent()).includes(e.selection.rule));
            await b(stage===2?(en?'Choose the form':'形を選んでみる'):stage===3?(en?'Choose the meaning':'意味を選んでみる'):(en?'Start the word-order puzzle':'語順パズルへ')).click();
          }
          const next=en?'Confirmed — next':'確認した・次へ';
          if(stage===2){
            const correct=e.selection.answer??e.words[e.selection.wordIndex].text,wrong=e.selection.options.find(o=>o.form!==correct);
            await b(wrong.form+' · '+wrong.roman).click();assert.equal(await b(next).count(),0);
            const answer=e.selection.options.find(o=>o.form===correct);await b(answer.form+' · '+answer.roman).click();
          }else if(stage===3){
            await b(e.meaningChoices.find(t=>t!==e.jp)).click();assert.equal(await b(next).count(),0);await b(e.jp).click();
          }else{
            for(const w of e.words)await b(w.text).filter({visible:true}).and(page.locator('button:not([disabled])')).first().click();
            await b(en?'Check the order':'並びを確かめる').click();
          }
          if(i===0&&j===0){await page.evaluate(()=>window.failStorage=true);await b(next).click();await page.waitForTimeout(30);assert.equal(await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('test-study')).ratings).length),0);await page.evaluate(()=>window.failStorage=false);}
          await b(next).click();
        }
        await page.getByRole('heading',{name:en?'Practice set complete':'今回の練習が終わりました',exact:true}).waitFor();
        if(i===0){await back();assert.equal(await page.evaluate(()=>window.route.name),'HomeTab');await page.evaluate(({themeId,title})=>window.navigate('GrammarGuide',{themeId,title}),{themeId,title:step.title});}
        else {await back();assert.equal(await page.evaluate(()=>window.route.name),'GrammarGuide');}
        await b(en?'Close lesson':'教材を閉じる').click();assert.equal(await page.evaluate(()=>window.route.name),'HomeTab');
      }
      const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('test-study')));
      assert.equal(Object.keys(saved.completed).length,36);assert.equal(Object.keys(saved.ratings).length,rated.size);assert(Object.values(saved.ratings).every(r=>r.result==='supported'&&r.streak===0));
      await page.evaluate(({themeId,title})=>window.navigate('GrammarGuide',{themeId,title}),{themeId:steps[0].guideThemeId,title:steps[0].title});await openPractice();
      const nextSession=await page.evaluate(()=>window.route.params.studySession);
      for(const stage of [2,3,4]){const old=firstSession.items.filter((_,i)=>firstSession.questionStages[i]===stage).map(r=>r.exerciseId);assert(!nextSession.items.filter((_,i)=>nextSession.questionStages[i]===stage).some(r=>old.includes(r.exerciseId)));}
      await page.evaluate(l=>window.boot(l,false),lang);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('test-study')).lettersRead.length),12);
      for(const [width,height,scale]of[[320,568,1],[390,844,1],[320,568,1.4],[844,390,1]]) {
        await page.setViewportSize({width,height});
        for(const name of ['HomeTab','LettersSounds','Practice']) {
          const params=name==='Practice'?{themeId:1,mode:'grammar',studySession:nextSession}:undefined;
          await page.evaluate(({lang,name,params,scale})=>window.boot(lang,false,{name,params},scale),{lang,name,params,scale});
          assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),`${lang} ${name} overflow ${width}/${scale}`);
          if(width===390)await page.screenshot({path:path.join(work,`previews/nepali-${VERSION}-${lang}-${name}.png`)});
        }
      }
      // Legacy route still opens a real screen, and its actual Back handler returns home.
      await page.evaluate(l=>window.boot(l,false),lang);await page.evaluate(()=>window.navigate('LearningPath'));await back();assert.equal(await page.evaluate(()=>window.route.name),'HomeTab');
      console.log('PASS '+lang+': 36 lessons × 15 questions, shuffled next set, resume, letters/audio controls, save failure and back round trips.');
    }
    assert.deepEqual(errors,[]);console.log('PASS: actual TSX interaction and small-screen/large-text layouts. Native iOS gestures still require device QA.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
