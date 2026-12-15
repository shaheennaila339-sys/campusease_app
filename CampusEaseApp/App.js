import React, {useState, useEffect, useContext, createContext} from 'react';
import {View, Text, TextInput, Pressable, ScrollView, Switch, Alert, StatusBar} from 'react-native';

// ---------- Mock data (same as the website) ----------
const PLACES = [
  {id: 'lib', name: 'Central Library', type: 'Library', f: ['Ramp', 'Lift', 'Tactile path', 'Accessible washroom'], note: 'Lift reaches all 3 floors.'},
  {id: 'cs', name: 'Computer Science Block', type: 'Department', f: ['Ramp', 'Lift', 'Accessible washroom'], note: 'Lift is on the east side.'},
  {id: 'cafe', name: 'Main Cafeteria', type: 'Food', f: ['Ramp', 'Accessible washroom'], note: 'Step-free entrance on the north side.'},
  {id: 'fee', name: 'Admin and Fee Office', type: 'Office', f: ['Ramp', 'Lift', 'Tactile path'], note: 'Counter 1 is lowered.'},
  {id: 'mosque', name: 'Campus Mosque', type: 'Prayer', f: ['Ramp', 'Accessible washroom'], note: 'Wudu area has a ramp.'},
  {id: 'med', name: 'Medical Centre', type: 'Health', f: ['Ramp', 'Lift', 'Tactile path', 'Accessible washroom'], note: 'Open 8 am to 8 pm.'},
];
const ROUTES = {
  sf: {mins: 7, steps: ['Start at the Main Gate and take the paved path.', 'Walk straight on the flat path with the tactile strip.', 'Turn at the fountain and use the ramp.', 'Enter the building. The lift is on your right.']},
  sh: {mins: 4, steps: ['Start at the Main Gate and walk straight.', 'Climb the steps in front of the fountain.', 'Enter through the main doors.']},
};
const REPORT_TYPES = ['Lift out of service', 'Ramp blocked', 'Tactile path broken', 'Other'];
const NEEDS = ['Wheelchair or mobility', 'Blind or low vision', 'Deaf or hard of hearing', 'Cognitive or learning difficulty'];
const REPORTS = [
  {id: 'R-101', type: 'Lift out of service', place: 'Computer Science Block', status: 'Open'},
  {id: 'R-102', type: 'Ramp blocked', place: 'Main Cafeteria', status: 'Open'},
];

// ---------- Shared UI ----------
const Ctx = createContext();
const useApp = () => useContext(Ctx);

function Txt({s = 16, b, c, style, children}) {
  const {th, k} = useApp();
  return <Text style={[{fontSize: s * k, fontWeight: b ? '700' : '400', color: c || th.ink, lineHeight: s * k * 1.4}, style]}>{children}</Text>;
}
function Btn({label, onPress, kind = 'main', hint}) {
  const {th, k} = useApp();
  const main = kind === 'main';
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint}
      style={{minHeight: 52, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, marginVertical: 6,
        borderRadius: 10, backgroundColor: main ? th.blue : 'transparent', borderWidth: main ? 0 : 0}}>
      <Text style={{fontSize: 17 * k, fontWeight: '700', color: main ? th.btnText : th.blue, textDecorationLine: main ? 'none' : 'underline'}}>{label}</Text>
    </Pressable>
  );
}
function Msg({m}) {
  const {th} = useApp();
  if (!m) return null;
  const err = m.t === 'error';
  return (
    <View accessibilityLiveRegion="polite" style={{padding: 12, marginVertical: 10, borderRadius: 8, borderLeftWidth: 8,
      backgroundColor: th.hc ? '#000' : err ? '#fdecea' : '#e6f4ea', borderColor: th.hc ? '#fff' : err ? '#7a0b0b' : '#0b4a1f'}}>
      <Txt b c={th.hc ? '#fff' : err ? '#7a0b0b' : '#0b4a1f'}>{(err ? 'Error: ' : 'Success: ') + m.x}</Txt>
    </View>
  );
}
function Field({label, ...p}) {
  const {th, k} = useApp();
  return (
    <View style={{marginTop: 14}}>
      <Txt b>{label}</Txt>
      <TextInput accessibilityLabel={label} placeholderTextColor="#777" {...p}
        style={{minHeight: 52, borderWidth: 2, borderColor: th.line, borderRadius: 8, padding: 10, fontSize: 16 * k, color: th.ink, backgroundColor: th.bg, textAlignVertical: p.multiline ? 'top' : 'center'}} />
    </View>
  );
}
function Choice({label, on, onPress}) {
  const {th, k} = useApp();
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{selected: on}} accessibilityLabel={label}
      style={{minHeight: 52, flexDirection: 'row', alignItems: 'center', padding: 12, marginVertical: 4, borderRadius: 8, borderWidth: 2, borderColor: on ? th.blue : th.line, backgroundColor: th.card}}>
      <Text style={{fontSize: 20 * k, color: th.blue, width: 32}}>{on ? '(x)' : '( )'}</Text>
      <Txt style={{flex: 1}} b={on}>{label}</Txt>
    </Pressable>
  );
}
function Card({children, onPress, label}) {
  const {th} = useApp();
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={label}
      style={{backgroundColor: th.card, borderWidth: 2, borderColor: th.hc ? '#fff' : '#dccfbb', borderRadius: 10, padding: 16, marginVertical: 6, minHeight: onPress ? 64 : 0}}>
      {children}
    </Pressable>
  );
}
function Tabs() {
  const {th, reset, cur, k} = useApp();
  const items = [['Home', 'Home'], ['Search', 'Find'], ['Saved', 'Saved'], ['Settings', 'Settings']];
  return (
    <View style={{flexDirection: 'row', borderTopWidth: 2, borderColor: th.line, backgroundColor: th.bg}}>
      {items.map(([n, l]) => (
        <Pressable key={n} onPress={() => reset(n)} accessibilityRole="tab" accessibilityState={{selected: cur === n}} accessibilityLabel={l}
          style={{flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', borderTopWidth: 4, borderColor: cur === n ? th.blue : 'transparent'}}>
          <Text style={{fontSize: 15 * k, fontWeight: cur === n ? '700' : '400', color: th.blue}}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}
function Page({title, children, tabs, noBack}) {
  const {th, back, depth} = useApp();
  return (
    <View style={{flex: 1}}>
      <View style={{backgroundColor: th.hc ? '#000' : '#4a2c1d', paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', borderBottomWidth: th.hc ? 2 : 4, borderColor: th.hc ? '#fff' : '#ff8fa3'}}>
        {depth > 1 && !noBack ? (
          <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Go back" style={{minHeight: 48, minWidth: 48, justifyContent: 'center'}}>
            <Text style={{color: th.hc ? '#ffeb3b' : '#fff', fontSize: 18, fontWeight: '700'}}>{'< Back'}</Text>
          </Pressable>
        ) : null}
        <Text accessibilityRole="header" style={{color: th.hc ? '#ffeb3b' : '#fff', fontSize: 20, fontWeight: '700', marginLeft: 8, flex: 1}}>{title}</Text>
      </View>
      <ScrollView contentContainerStyle={{padding: 16}} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      {tabs ? <Tabs /> : null}
    </View>
  );
}
const validMail = e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

// ---------- Screens (12) ----------
function Splash() {  // 1
  const {reset, th} = useApp();
  useEffect(() => { const t = setTimeout(() => reset('Onboard'), 1800); return () => clearTimeout(t); }, []);
  return (
    <View style={{flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: th.hc ? '#000' : '#4a2c1d'}}>
      <Text style={{fontSize: 40, fontWeight: '700', color: th.hc ? '#ffeb3b' : '#fff'}}>CampusEase</Text>
      <Text style={{fontSize: 18, color: th.hc ? '#fff' : '#ff8fa3', marginTop: 8}}>Campus navigation for every student</Text>
    </View>
  );
}
function Onboard() {  // 2
  const {go} = useApp();
  return (
    <Page title="Welcome" noBack>
      <Txt s={28} b>Find your way, step-free</Txt>
      <Card><Txt b>Step-free routes</Txt><Txt>Clear directions that avoid stairs.</Txt></Card>
      <Card><Txt b>Live alerts</Txt><Txt>See when a lift or ramp is out of service.</Txt></Card>
      <Card><Txt b>Report problems</Txt><Txt>Tell the disability office in seconds.</Txt></Card>
      <Btn label="Get started" onPress={() => go('Login')} />
    </Page>
  );
}
function Login() {  // 3
  const {up, reset, st} = useApp();
  const [e, setE] = useState(''), [p, setP] = useState(''), [m, setM] = useState(null);
  const submit = () => {
    const em = e.trim().toLowerCase();
    if (!em) return setM({t: 'error', x: 'Enter your email address.'});
    if (!validMail(em)) return setM({t: 'error', x: 'Enter a valid email, like name@campus.edu.'});
    if (!p) return setM({t: 'error', x: 'Enter your password.'});
    if (em !== 'demo@campus.edu' || p !== 'Campus@123') return setM({t: 'error', x: 'Email or password is incorrect. Check both and try again.'});
    up({user: 'Demo Student'}); setM({t: 'success', x: 'Login successful.'});
    setTimeout(() => reset(st.seenTour ? 'Setup' : 'Tour'), 700);
  };
  return (
    <Page title="Log in" noBack>
      <Txt>Demo account: demo@campus.edu / Campus@123</Txt>
      <Txt s={14}>Your details stay on this phone.</Txt>
      <Msg m={m} />
      <Field label="Email address" value={e} onChangeText={setE} keyboardType="email-address" autoCapitalize="none" />
      <Field label="Password" value={p} onChangeText={setP} secureTextEntry />
      <View style={{height: 12}} />
      <Btn label="Log in" onPress={submit} />
    </Page>
  );
}
function Setup() {  // 4
  const {up, reset, st} = useApp();
  const [n, setN] = useState(st.needs);
  const tog = x => setN(a => a.includes(x) ? a.filter(y => y !== x) : [...a, x]);
  return (
    <Page title="Your needs" noBack>
      <Txt>Tell us what helps you. This is optional and can be changed later.</Txt>
      {NEEDS.map(x => (
        <View key={x} style={{flexDirection: 'row', alignItems: 'center', minHeight: 56, justifyContent: 'space-between'}}>
          <Txt style={{flex: 1}}>{x}</Txt>
          <Switch value={n.includes(x)} onValueChange={() => tog(x)} accessibilityLabel={x} />
        </View>
      ))}
      <Btn label="Continue" onPress={() => { up({needs: n}); reset('Home'); }} />
      <Btn kind="link" label="Skip for now" onPress={() => reset('Home')} />
    </Page>
  );
}
function Home() {  // 5
  const {st, go, reset} = useApp();
  const open = st.reports.filter(r => r.status === 'Open');
  const tiles = [['Find a route', 'Go to a building step-free', () => reset('Search')], ['Report an obstacle', 'Broken lift or blocked ramp', () => go('Report')], ['Saved routes', 'Your favourite routes', () => reset('Saved')], ['Settings', 'Text size and contrast', () => reset('Settings')]];
  return (
    <Page title="Home" tabs noBack>
      <Txt s={24} b>Hello, {st.user}</Txt>
      {tiles.map(([a, b, f]) => <Card key={a} onPress={f} label={a + '. ' + b}><Txt b s={18}>{a}</Txt><Txt>{b}</Txt></Card>)}
      <Btn kind="link" label="Watch the quick demo" onPress={() => go('Tour', {again: true})} />
      <Txt s={20} b style={{marginTop: 12}}>Alerts on campus</Txt>
      {open.length ? open.map(r => <Card key={r.id}><Txt b>{r.type}</Txt><Txt>{r.place}. Status: {r.status}.</Txt></Card>) : <Txt>No open alerts.</Txt>}
    </Page>
  );
}
function Search() {  // 6
  const {go} = useApp();
  const [q, setQ] = useState('');
  const list = PLACES.filter(p => p.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Page title="Find a place" tabs noBack>
      <Field label="Search for a building" value={q} onChangeText={setQ} />
      <Txt style={{marginTop: 8}}>{list.length} {list.length === 1 ? 'place' : 'places'} found</Txt>
      {list.map(p => <Card key={p.id} onPress={() => go('Place', {id: p.id})} label={p.name + '. ' + p.type}><Txt b s={18}>{p.name}</Txt><Txt>{p.type}</Txt></Card>)}
      {list.length === 0 ? <Txt>No place matches your search. Try a shorter name.</Txt> : null}
    </Page>
  );
}
function Place({p}) {  // 7
  const {go, th} = useApp();
  const pl = PLACES.find(x => x.id === p.id);
  return (
    <Page title={pl.name}>
      <Txt>{pl.type}. {pl.note}</Txt>
      <Txt s={20} b style={{marginTop: 12}}>Accessibility features</Txt>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', marginVertical: 8}}>
        {pl.f.map(f => <View key={f} style={{borderWidth: 2, borderColor: th.blue, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4, margin: 3}}><Txt s={15}>{f}</Txt></View>)}
      </View>
      <Btn label="Get a route" onPress={() => go('Options', {id: pl.id})} />
    </Page>
  );
}
function Options({p}) {  // 8
  const {go} = useApp();
  const [t, setT] = useState('sf');
  const pl = PLACES.find(x => x.id === p.id);
  return (
    <Page title="Choose route">
      <Txt s={20} b>To {pl.name}</Txt>
      <Choice on={t === 'sf'} label={'Step-free route, about ' + ROUTES.sf.mins + ' minutes'} onPress={() => setT('sf')} />
      <Choice on={t === 'sh'} label={'Shortest route, about ' + ROUTES.sh.mins + ' minutes (has stairs)'} onPress={() => setT('sh')} />
      <View style={{height: 12}} />
      <Btn label="Start navigation" onPress={() => go('Nav', {id: pl.id, t})} />
    </Page>
  );
}
function Nav({p}) {  // 9
  const {st, up, reset} = useApp();
  const [i, setI] = useState(0), [m, setM] = useState(null), [fb, setFb] = useState('');
  const pl = PLACES.find(x => x.id === p.id), r = ROUTES[p.t], done = i >= r.steps.length;
  const save = () => {
    if (st.saved.some(s => s.id === p.id && s.t === p.t)) return setM({t: 'error', x: 'This route is already saved.'});
    up({saved: [...st.saved, {id: p.id, t: p.t}]}); setM({t: 'success', x: 'Route saved. Find it under Saved.'});
  };
  return (
    <Page title={'To ' + pl.name}>
      {done ? (
        <>
          <Txt s={26} b>You have arrived</Txt>
          <Txt>Well done, you reached {pl.name} on your own.</Txt>
          <Txt b style={{marginTop: 12}}>How was this route?</Txt>
          {['Helpful', 'Okay', 'Confusing'].map(x => (
            <Choice key={x} label={x} on={fb === x} onPress={() => { setFb(x); up({feedback: [...(st.feedback || []), {id: p.id, r: x}]}); setM({t: 'success', x: 'Thank you for your feedback. It helps us improve.'}); }} />
          ))}
          <Msg m={m} />
          <Btn label="Save this route" onPress={save} />
          <Btn kind="link" label="Back to home" onPress={() => reset('Home')} />
        </>
      ) : (
        <>
          <Txt b>Step {i + 1} of {r.steps.length}</Txt>
          <Card><Txt s={22} b>{r.steps[i]}</Txt></Card>
          <Btn label={i === r.steps.length - 1 ? 'I have arrived' : 'Next step'} onPress={() => setI(i + 1)} />
          {i > 0 ? <Btn kind="link" label="Previous step" onPress={() => setI(i - 1)} /> : null}
        </>
      )}
    </Page>
  );
}
function Report() {  // 10
  const {st, up} = useApp();
  const [ty, setTy] = useState(''), [pl, setPl] = useState(''), [d, setD] = useState(''), [m, setM] = useState(null);
  const submit = () => {
    if (!ty) return setM({t: 'error', x: 'Choose the type of problem.'});
    if (!pl) return setM({t: 'error', x: 'Choose where the problem is.'});
    if (d.trim().length < 10) return setM({t: 'error', x: 'Describe the problem in at least 10 characters.'});
    const id = 'R-' + (101 + st.reports.length);
    up({reports: [...st.reports, {id, type: ty, place: pl, status: 'Open'}]});
    setTy(''); setPl(''); setD('');
    setM({t: 'success', x: 'Thank you. Your report ' + id + ' was sent to the disability office.'});
  };
  return (
    <Page title="Report an obstacle">
      <Msg m={m} />
      <Txt b style={{marginTop: 8}}>Type of problem</Txt>
      {REPORT_TYPES.map(x => <Choice key={x} label={x} on={ty === x} onPress={() => setTy(x)} />)}
      <Txt b style={{marginTop: 12}}>Where is it?</Txt>
      {PLACES.map(x => <Choice key={x.id} label={x.name} on={pl === x.name} onPress={() => setPl(x.name)} />)}
      <Field label="Describe the problem" value={d} onChangeText={setD} multiline numberOfLines={4} />
      <View style={{height: 12}} />
      <Btn label="Send report" onPress={submit} />
    </Page>
  );
}
function Saved() {  // 11
  const {st, up, go} = useApp();
  const [m, setM] = useState(null);
  const remove = i => Alert.alert('Remove route', 'Remove this saved route?', [
    {text: 'Cancel', style: 'cancel'},
    {text: 'Remove', style: 'destructive', onPress: () => { up({saved: st.saved.filter((_, j) => j !== i)}); setM({t: 'success', x: 'Route removed.'}); }},
  ]);
  return (
    <Page title="Saved routes" tabs noBack>
      <Msg m={m} />
      {st.saved.length === 0 ? <Txt>You have no saved routes yet. Finish a route and tap Save this route.</Txt> : null}
      {st.saved.map((s, i) => {
        const pl = PLACES.find(x => x.id === s.id);
        return (
          <Card key={i}>
            <Txt b s={18}>{pl.name}</Txt><Txt>{s.t === 'sf' ? 'Step-free route' : 'Shortest route'}</Txt>
            <Btn kind="link" label="View steps" onPress={() => go('Nav', {id: s.id, t: s.t})} />
            <Btn kind="link" label={'Remove route to ' + pl.name} onPress={() => remove(i)} />
          </Card>
        );
      })}
    </Page>
  );
}
function Settings() {  // 12
  const {st, up, reset, go} = useApp();
  const out = () => Alert.alert('Log out', 'Do you want to log out?', [
    {text: 'Cancel', style: 'cancel'}, {text: 'Log out', onPress: () => reset('Login')}]);
  return (
    <Page title="Settings" tabs noBack>
      <View style={{flexDirection: 'row', alignItems: 'center', minHeight: 56, justifyContent: 'space-between'}}>
        <Txt style={{flex: 1}} b>High contrast (black and yellow)</Txt>
        <Switch value={st.hc} onValueChange={v => up({hc: v})} accessibilityLabel="High contrast" />
      </View>
      <Txt b style={{marginTop: 12}}>Text size</Txt>
      <Choice label="Normal" on={!st.big} onPress={() => up({big: false})} />
      <Choice label="Large" on={st.big} onPress={() => up({big: true})} />
      <Txt style={{marginTop: 8}}>Changes are applied straight away.</Txt>
      <View style={{height: 12}} />
      <Btn kind="link" label="Watch the quick demo" onPress={() => go('Tour', {again: true})} />
      <Btn kind="link" label="Log out" onPress={out} />
    </Page>
  );
}

const TOUR = [
  {h: 'Log in', t: 'Use your campus email and password.', m: 'Email address', b: 'Log in'},
  {h: 'Tell us what helps you', t: 'Switch on the options that match your needs. This is optional.', m: 'Wheelchair or mobility', b: 'Continue'},
  {h: 'Find a place', t: 'Type a building name, or pick one from the list.', m: 'Central Library', b: 'Get a route'},
  {h: 'Choose a step-free route', t: 'We show the route with no stairs and how long it takes.', m: 'Step-free route, 7 minutes', b: 'Start navigation'},
  {h: 'Follow one step at a time', t: 'Tap Next step after you finish each instruction.', m: 'Step 2 of 4', b: 'Next step'},
  {h: 'Report a problem', t: 'Tell the disability office about a broken lift or blocked ramp.', m: 'Lift out of service', b: 'Send report'},
];
function Tour({p}) {  // Quick demo for first-time users
  const {th, up, back, reset} = useApp();
  const [i, setI] = useState(0), [play, setPlay] = useState(true);
  const last = i === TOUR.length - 1, s = TOUR[i];
  useEffect(() => {
    if (!play || last) return;
    const t = setTimeout(() => setI(x => x + 1), 4000);
    return () => clearTimeout(t);
  }, [i, play]);
  const finish = () => { up({seenTour: true}); if (p.again) back(); else reset('Setup'); };
  return (
    <Page title="Quick demo" noBack>
      <Txt b>Step {i + 1} of {TOUR.length}</Txt>
      <Txt s={24} b>{s.h}</Txt>
      <Txt>{s.t}</Txt>
      <View accessibilityLabel={'Example screen. ' + s.m + '. Button: ' + s.b} style={{alignSelf: 'center', width: 250, marginVertical: 16, borderWidth: 3, borderColor: th.line, borderRadius: 24, overflow: 'hidden', backgroundColor: th.bg}}>
        <View style={{backgroundColor: '#4a2c1d', padding: 10, borderBottomWidth: 4, borderColor: '#ff8fa3'}}><Text style={{color: '#fff', fontWeight: '700'}}>CampusEase</Text></View>
        <View style={{padding: 14}}>
          <View style={{borderWidth: 2, borderColor: th.line, borderRadius: 8, padding: 12, backgroundColor: th.card}}><Txt s={15}>{s.m}</Txt></View>
          <View style={{marginTop: 14, borderWidth: 4, borderColor: '#ff8fa3', borderRadius: 12, padding: 2}}>
            <View style={{backgroundColor: th.blue, borderRadius: 8, minHeight: 44, alignItems: 'center', justifyContent: 'center'}}><Text style={{color: th.btnText, fontWeight: '700'}}>{s.b}</Text></View>
          </View>
          <Txt s={13} style={{textAlign: 'center', marginTop: 6}}>Tap here</Txt>
        </View>
      </View>
      <Btn label={last ? 'Start using CampusEase' : 'Next'} onPress={last ? finish : () => setI(i + 1)} />
      {i > 0 ? <Btn kind="link" label="Previous" onPress={() => setI(i - 1)} /> : null}
      {!last ? <Btn kind="link" label={play ? 'Pause' : 'Play'} onPress={() => setPlay(!play)} /> : null}
      {!last ? <Btn kind="link" label="Skip demo" onPress={finish} /> : null}
    </Page>
  );
}

const SCREENS = {Splash, Onboard, Login, Tour, Setup, Home, Search, Place, Options, Nav, Report, Saved, Settings};

export default function App() {
  const [stack, setStack] = useState([{n: 'Splash', p: {}}]);
  const [st, setSt] = useState({user: '', hc: false, big: false, saved: [], reports: REPORTS, needs: [], seenTour: false, feedback: []});
  const cur = stack[stack.length - 1], Screen = SCREENS[cur.n];
  const th = st.hc
    ? {bg: '#000', ink: '#fff', card: '#111', blue: '#ffeb3b', btnText: '#000', line: '#fff', hc: true}
    : {bg: '#f7f1e8', ink: '#241a14', card: '#fffcf7', blue: '#0b6e78', btnText: '#fff', line: '#7a6a5c', hc: false};
  const api = {
    st, th, k: st.big ? 1.25 : 1, cur: cur.n, depth: stack.length,
    up: o => setSt(s => ({...s, ...o})),
    go: (n, p = {}) => setStack(s => [...s, {n, p}]),
    reset: (n, p = {}) => setStack([{n, p}]),
    back: () => setStack(s => (s.length > 1 ? s.slice(0, -1) : s)),
  };
  return (
    <Ctx.Provider value={api}>
      <View style={{flex: 1, backgroundColor: th.bg, paddingTop: StatusBar.currentHeight || 40}}>
        <StatusBar barStyle={st.hc ? 'light-content' : 'dark-content'} />
        <Screen p={cur.p} />
      </View>
    </Ctx.Provider>
  );
}
