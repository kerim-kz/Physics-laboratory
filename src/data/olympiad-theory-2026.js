// Физикадан Республикалық олимпиаданың қорытынды кезеңі (Астана, 2026 жылғы 21 наурыз), теориялық тур, 9–11-сынып.
// Шарттар (тек қазақша) мен ресми шешімдер «Дарын» PDF-терінен tools/split-theory-pdf.py арқылы суретке бөлінген:
// public/img/olympiad/<k>/q<N>-<i>.png (шарт), s<N>-<i>.png (ресми шешім). Әр есептің бөлімдері (1A, 1B, 1C) — бөлек есеп.
//
// Ұпайлар ресми бағалау кестесіне сәйкес (0,1-ге дейінгі бөлшекпен): әр жауаптың pts-і — сол пункттің барлық
// формулаларының ұпайы. Автоматты тексерілмейтін бөліктер (график, сызба, «қандай жағдайда») — self.
// ex — дұрыс жазылған жауаптың мысалы (тек тесттерде қолданылады), traps — ресми шешімдегі қате формула/сан.
//
// Ресми шешімдерде табылған қателер (note өрісінде түсіндірілген, сайт дұрыс жауапты қабылдайды):
//   9-сынып 1B — (8)–(11) алгебралық қате; дұрысы R = αF (ресми жауап α → 0 кезінде D/2 береді);
//   9-сынып №2 — (12)-де (1−η) көбейткіші жоғалған: μ₀ = μ₂*(T_out−T_in)/((1−η)(T_sup−T_ret));
//   10-сынып №2 — (28)-де соңғы мүшеде cos ωt жоғалған, (19)-да таңба қатесі;
//   10-сынып №3 — (28)-дің сандық мәні 12 есе қате: T₀ ≈ 3,06·10⁴ К (ресми 3,68·10⁵ К);
//   11-сынып №3 — (31): I_M ≈ 1,18 мА (ресми 11,8 мА); (37): 𝓕₀ ≈ 78,8 А (ресми 15,75 А, I_M = 11,25 мА).

const T = String.raw;
const rnd = (a, b) => a + Math.random() * (b - a);

export const IMG26 = {"2026-respa-9-t":{"c":{"1A":[["q1A-1.png",1122,303]],"1B":[["q1B-1.png",1122,429]],"1C":[["q1C-1.png",1123,423],["qapp-1.png",1122,808]],"2":[["q2-1.png",1123,1556]],"3":[["q3-1.png",1123,1531],["q3-2.png",1122,776]]},"s":{"1A":[["s1A-1.png",1124,1484],["s1A-2.png",1123,390]],"1B":[["s1B-1.png",1122,1133],["s1B-2.png",1122,1518],["s1B-3.png",1123,1451]],"1C":[["s1C-1.png",1123,1481]],"2":[["s2-1.png",1123,1780],["s2-2.png",1122,1197]],"3":[["s3-1.png",1120,377],["s3-2.png",1122,1566],["s3-3.png",1120,1549],["s3-4.png",1120,1572],["s3-5.png",1122,1483],["s3-6.png",1122,903]]}},"2026-respa-10-t":{"c":{"1A":[["q1A-1.png",1123,332],["qapp-1.png",1144,734]],"1B":[["q1B-1.png",1123,332]],"1C":[["q1C-1.png",1123,564]],"2":[["q2-1.png",1124,1556],["q2-2.png",1123,1556]],"3":[["q3-1.png",1124,1539],["q3-2.png",1124,1010]]},"s":{"1A":[["s1A-1.png",1124,1510],["s1A-2.png",1123,616]],"1B":[["s1B-1.png",1122,923],["s1B-2.png",1124,1571],["s1B-3.png",1123,878]],"1C":[["s1C-1.png",1122,660],["s1C-2.png",1123,1573],["s1C-3.png",1123,1345]],"2":[["s2-1.png",1123,1669],["s2-2.png",1123,1569],["s2-3.png",1123,1573],["s2-4.png",1123,1563],["s2-5.png",1122,1081]],"3":[["s3-1.png",1122,462],["s3-2.png",1123,1573],["s3-3.png",1122,1569],["s3-4.png",1122,1523],["s3-5.png",1122,487]]}},"2026-respa-11-t":{"c":{"1A":[["q1A-1.png",1124,469]],"1B":[["q1B-1.png",1124,593]],"1C":[["q1C-1.png",1124,276]],"2":[["q2-1.png",1124,1556],["q2-2.png",1123,1556],["q2-3.png",1122,1556]],"3":[["q3-1.png",1123,1507],["q3-2.png",1123,1556],["q3-3.png",1123,1556]]},"s":{"1A":[["s1A-1.png",1122,1512],["s1A-2.png",1124,1103]],"1B":[["s1B-1.png",1123,432],["s1B-2.png",1123,1571],["s1B-3.png",1123,1530],["s1B-4.png",1123,1095]],"1C":[["s1C-1.png",1122,437],["s1C-2.png",1133,1571],["s1C-3.png",1123,831]],"2":[["s2-1.png",1122,738],["s2-2.png",1123,1570],["s2-3.png",1122,1571],["s2-4.png",1122,1566],["s2-5.png",1122,1534],["s2-6.png",1122,1466]],"3":[["s3-1.png",1123,1572],["s3-2.png",1123,1570],["s3-3.png",1124,1572],["s3-4.png",1123,1512],["s3-5.png",1122,1550],["s3-6.png",1122,257]]}}};

const num = (id, label, unit, value, pts, tex, more = {}) => ({ id, label, unit, type: 'num', value, tol: 0.02, pts, tex, ...more });
const expr = (id, label, vars, pts, sample, f, tex, ex, more = {}) => ({ id, label, unit: '', type: 'expr', vars, pts, sample, f, tex, ex, ...more });
const self = (id, pts, text) => ({ id, pts, text });

// ============================== 9-сынып ==============================
const R9 = [
  {
    n: '1A', pts: 4, t: 'Екінші мүмкіндік (трамплин)',
    hint: T`Серпімді шағылғанда жылдамдық модулі сақталады, ал бағыты бұрылады: доп трамплинге горизонттан төмен $\theta$ бұрышпен түссе, шағылғаннан кейін горизонтпен $\varphi=\theta+2\alpha$ бұрыш жасайды. Екі параболаның қашықтығын қосып, $\theta$ бойынша максимумын ізде — және трамплинсіз лақтырумен салыстыруды ұмытпа.`,
    answers: [
      expr('X1', T`X_{\max}\ (\alpha<30^\circ)`, ['V0', 'g', 'alpha'], 3,
        () => ({ V0: rnd(2, 20), g: rnd(9, 11), alpha: rnd(0.05, 0.5) }), (v) => 2 * v.V0 ** 2 * Math.cos(2 * v.alpha) / v.g,
        T`X_{\max}=\dfrac{2V_0^2}{g}\cos2\alpha`, '2V0^2cos(2alpha)/g'),
      expr('X2', T`X_{\max}\ (\alpha\ge30^\circ)`, ['V0', 'g', 'alpha'], 0.5,
        () => ({ V0: rnd(2, 20), g: rnd(9, 11), alpha: rnd(0.55, 0.75) }), (v) => v.V0 ** 2 / v.g, T`X_{\max}=\dfrac{V_0^2}{g}`, 'V0^2/g'),
      num('ac', T`\alpha_c`, '°', 30, 0.5, T`\alpha_c=30^\circ`, { tol: 0.005 }),
    ],
    self: [],
    analysis: [
      T`Допты горизонтқа $\theta$ бұрышпен лақтырсақ, ол трамплинге дәл сондай $\theta$ бұрышпен (горизонттан төмен) түседі. Пластина $\alpha$ бұрышпен көлбеу болғандықтан, серпімді шағылудан кейін жылдамдық горизонтпен $\varphi=\theta+2\alpha$ бұрыш жасайды, ал модулі $V_0$ күйінде қалады.`,
      T`Жалпы қашықтық — екі параболаның қосындысы: $X=\dfrac{V_0^2}{g}\sin2\theta+\dfrac{V_0^2}{g}\sin(2\theta+4\alpha)=\dfrac{2V_0^2}{g}\sin(2\theta+2\alpha)\cos2\alpha$.`,
      T`Максимум $\sin(2\theta+2\alpha)=1$ кезінде, яғни $\theta_m=45^\circ-\alpha$: $X_m=\dfrac{2V_0^2}{g}\cos2\alpha$.`,
      T`Бірақ трамплинді доп жетпейтін жерге қоюға болады — сонда кәдімгі ең үлкен қашықтық $\dfrac{V_0^2}{g}$. Екеуі тең болатын шекті бұрыш: $2\cos2\alpha_c=1$ ⇒ $\alpha_c=30^\circ$.`,
      T`Жауап: $\alpha<30^\circ$ болса $X_{\max}=\dfrac{2V_0^2}{g}\cos2\alpha$ (трамплин пайдалы), $\alpha\ge30^\circ$ болса $X_{\max}=\dfrac{V_0^2}{g}$ (трамплинді пайдаланбаған тиімді).`,
    ],
    mistake: T`Тек трамплинмен есептеп, $\alpha$ үлкен болғанда трамплинсіз лақтыру ұтымдырақ екенін ескермеу. Шартсыз әрі негіздемесіз жалғыз $V_0^2/g$ жауабына ресми бағалауда ұпай берілмейді.`,
  },
  {
    n: '1B', pts: 4, t: 'Нәзік мәселе (бұдыр линза)',
    hint: T`Әр ойық — фокус аралығы $f$ шашыратқыш линза: оны $\alpha$ мен $d$ арқылы тап. Үлкен линза кез келген параллель сәулені фокусқа бұрады, ал ойық оны қосымша $\pm\alpha$ бұрышқа ауытқытады. Фокустық жазықтықта сәуленің қай жерге түсетінін есепте.`,
    answers: [
      expr('f', T`f\ (\text{бір ойық})`, ['d', 'alpha'], 0.5, () => ({ d: rnd(1e-5, 1e-4), alpha: rnd(0.005, 0.05) }),
        (v) => v.d / (2 * v.alpha), T`f=\dfrac{d}{2\alpha}`, 'd/(2alpha)'),
      expr('R', 'R', ['alpha', 'F', 'D', 'd'], 3.5,
        () => ({ alpha: rnd(0.005, 0.05), F: rnd(0.05, 0.5), D: rnd(0.02, 0.1), d: rnd(1e-5, 1e-4) }), (v) => v.alpha * v.F,
        T`R\approx\alpha F`, 'alpha*F', {
          traps: [
            { f: (v) => v.D / 2 * (1 - 2 * v.alpha * v.F / v.d) + v.F * v.alpha, msg: T`Бұл — ресми шешімдегі (10)-формула. Онда алгебралық қате бар: $\alpha\to0$ болса, ол $R\to D/2$ береді, ал мінсіз линзаның фокусында дақ нүктеге айналуы тиіс. Талдауды қара.` },
            { f: (v) => v.D / 2 * (2 * v.alpha * v.F / v.d - 1) + v.F * v.alpha, msg: T`Бұл — ресми шешімдегі (11)-формула. Онда алгебралық қате бар — талдауды қара.` },
          ],
        }),
    ],
    self: [],
    analysis: [
      T`Ені $d$ параллель шоқ бір ойықтан өткенде $2\alpha$ бұрышпен шашырайды: $\dfrac{d}{2f}=\tan\alpha\approx\alpha$ ⇒ $f=\dfrac{d}{2\alpha}$.`,
      T`Үлкен линза (фокусы $F$) осьтен $y$ қашықтықта өтетін параллель сәулені $\dfrac{y}{F}$ бұрышқа бұрады — бұдырсыз линзада барлық сәуле фокустық жазықтықтағы бір нүктеге жиналады.`,
      T`Бұдыр бет — жұқа шашыратқыш линзалар қабаты. Сәуле ойық центрінен $s$ қашықтықта өтсе, қосымша $\dfrac{s}{f}$ бұрышқа ауытқиды; $s\in[-d/2;\ d/2]$, сондықтан ауытқу $\delta\in[-\alpha;\ \alpha]$.`,
      T`Фокустық жазықтықта (линзадан $F$ қашықтықта) сәуленің осьтен қашықтығы: $y-F\cdot\dfrac{y}{F}+F\delta=F\delta$. Сәуленің линзаның қай жерінен өткені ($y$) қысқарады!`,
      T`Демек жарықтанған дөңгелектің радиусы $R=\alpha F$ — ол $D$-ға да, $d$-ға да тәуелсіз. Тексеру: $\alpha\to0$ болса $R\to0$, мінсіз линза параллель шоқты нүктеге жинайды. Ресми шешімнің $F=f$ жағдайындағы (12) жауабы да осы.`,
    ],
    note: T`Ресми шешімнің (8)–(11) формулаларында алгебралық қате бар. (3)-те $h=f\tan\varphi$ деп алынған, сондықтан (6)-ға қойғанда $F\cdot\dfrac{h}{f}=F\tan\varphi=\dfrac{D}{2}$ болуы керек еді; ресми шешімде оның орнына $\dfrac{D}{2}\cdot\dfrac{F}{f}$ жазылған. Дұрыс есептесек, (6) мен (7) екеуі де $R_1=R_2=\alpha F$ береді. Ресми (10)–(11) жауаптары $\alpha\to0$ кезінде $R\to D/2$ береді — бұл мүмкін емес. Сайт $R=\alpha F$ жауабын қабылдайды.`,
    mistake: T`Үлкен линзаның сәулені фокусқа бұратынын ұмытып, $D/2$ мен $\alpha F$-ті қосу. Фокустық жазықтықта тек ойықтардың ауытқуы ғана қалады.`,
  },
  {
    n: '1C', pts: 3, t: 'Ах, қандай ВАС!',
    hint: T`Алдымен диодқа қара: «+» нүктесінен «−» нүктесіне қарай ток жоғарғы тармақта диод үшбұрышына қарсы жүреді. Содан кейін тізбектің ВАС-ы мен $U=\xi_0-IR$ түзуінің қиылысын 1-Қосымшадағы графиктен тап.`,
    answers: [
      expr('line', T`U(I)`, ['xi0', 'I', 'R'], 0.5, () => ({ xi0: rnd(1, 10), I: rnd(0, 5), R: rnd(0.1, 3) }), (v) => v.xi0 - v.I * v.R,
        T`U=\xi_0-IR=5-\tfrac23I`, 'xi0-I*R', { help: T`Резистор мен көзді ескергенде микросхемадағы кернеу: $\xi_0$ — xi0 деп жаз.` }),
      num('I', 'I', 'А', 3.5, 0.5, T`I\approx3{,}5\ \text{А}\ (3{,}25\ldots3{,}75)`, { tol: 0.072 }),
      num('U', 'U', 'В', 2.75, 0.5, T`U\approx2{,}7\ \text{В}\ (2{,}5\ldots3{,}0)`, { tol: 0.091 }),
    ],
    self: [
      self('diode', 0.5, 'Диод «+» → «−» бағытындағы токты өткізбейтінін, сондықтан жоғарғы тармақтан ток жүрмейтінін және микросхеманың ВАС-ы кристалдың ВАС-ымен бірдей екенін көрсеттім.'),
      self('kirch', 1, T`Кирхгоф теңдеулер жүйесін ($\xi_0=U+IR$, $U=U(I)$) жазып, түзуді 1-Қосымшадағы графикке салдым.`),
    ],
    analysis: [
      T`Сыртқы көз «+» → «−» бағытында ток жібереді. Жоғарғы тармақтағы идеал диод бұл бағытта (оңға) ток өткізбейді — ресми шешім бойынша жоғарғы тармақтан ток жүрмейді.`,
      T`Сонда микросхеманың ВАС-ы — төменгі кристалдың ВАС-ы, яғни 1-Қосымшадағы қисықтың өзі.`,
      T`Резисторды тізбектей қосқанда Кирхгоф заңы: $\xi_0=U+IR$ ⇒ $U=5-\dfrac23I$ (вольт, ампер). Бұл — графиктегі түзу: $(0;\ 5)$ және $(7{,}5;\ 0)$ нүктелері арқылы өтеді.`,
      T`Түзу мен қисықтың қиылысу нүктесі: $I\approx3{,}5$ А, $U\approx2{,}7$ В. Графиктен оқу дәлдігін ескеріп, ресми шешім $I\in[3{,}25;\ 3{,}75]$ А, $U\in[2{,}5;\ 3{,}0]$ В аралығын қабылдайды — сайт та солай тексереді.`,
    ],
    mistake: 'Диодтың бағытын тексермей, екі кристалды да параллель жұмыс істейді деп санау.',
  },
  {
    n: '2', pts: 9, t: 'ДӨО-ның энергетикалық балансы',
    hint: T`Стационар режимде серверлер бөлетін бүкіл қуат сумен әкетіледі: $P_{\mathrm{IT}}=P_{\mathrm{cool}}$. Оңтайлы шығынды табу үшін $P_{\mathrm{total}}(\mu)$ функциясының туындысын нөлге теңе. Жылу сорғысының ПӘК-і $\eta=A/Q_{\mathrm{out}}$.`,
    answers: (() => {
      const base = () => { const c = rnd(3000, 5000), alpha = rnd(10, 100); return { c, alpha, mu: alpha / c * rnd(1.5, 5), P0: rnd(1e3, 1e4), Tin: rnd(280, 300), k: rnd(10, 100), eta: rnd(0.1, 0.6) }; };
      return [
        expr('Pc', T`P_{\mathrm{cool}}`, ['c', 'mu', 'Tout', 'Tin'], 0.5, () => ({ c: rnd(3000, 5000), mu: rnd(0.1, 2), Tout: rnd(310, 340), Tin: rnd(280, 300) }),
          (v) => v.c * v.mu * (v.Tout - v.Tin), T`P_{\mathrm{cool}}=c\mu(T_{\mathrm{out}}-T_{\mathrm{in}})`, 'c*mu*(Tout-Tin)'),
        expr('Tout', T`T_{\mathrm{out}}`, ['P0', 'c', 'mu', 'Tin', 'alpha'], 1, base, (v) => (v.P0 + v.c * v.mu * v.Tin) / (v.c * v.mu - v.alpha),
          T`T_{\mathrm{out}}=\dfrac{P_0+c\mu T_{\mathrm{in}}}{c\mu-\alpha}`, '(P0+c*mu*Tin)/(c*mu-alpha)'),
        expr('mumin', T`\mu_{\min}`, ['alpha', 'c'], 1, base, (v) => v.alpha / v.c, T`\mu>\dfrac{\alpha}{c}`, 'alpha/c'),
        expr('mu1', T`\mu_1^*`, ['alpha', 'c', 'P0', 'Tin', 'k'], 1.5, base,
          (v) => v.alpha / v.c + Math.sqrt((v.alpha * v.P0 + v.alpha ** 2 * v.Tin) / (v.c * v.k)),
          T`\mu_1^*=\dfrac{\alpha}{c}+\sqrt{\dfrac{\alpha P_0+\alpha^2T_{\mathrm{in}}}{ck}}`, 'alpha/c+sqrt((alpha*P0+alpha^2*Tin)/(c*k))'),
        expr('A1', T`A\ (Q_{\mathrm{in}},\,Q_{\mathrm{out}})`, ['Qout', 'Qin'], 0.5, () => ({ Qin: rnd(100, 1000), Qout: rnd(1100, 3000) }),
          (v) => v.Qout - v.Qin, T`A=Q_{\mathrm{out}}-Q_{\mathrm{in}}`, 'Qout-Qin'),
        expr('A2', T`A\ (Q_{\mathrm{in}},\,\eta)`, ['eta', 'Qin'], 1, () => ({ Qin: rnd(100, 1000), eta: rnd(0.1, 0.7) }),
          (v) => v.eta * v.Qin / (1 - v.eta), T`A=\dfrac{\eta Q_{\mathrm{in}}}{1-\eta}`, 'eta*Qin/(1-eta)'),
        expr('Php', T`P_{\mathrm{hp}}`, ['eta', 'PIT'], 1, () => ({ PIT: rnd(1e3, 1e4), eta: rnd(0.1, 0.7) }),
          (v) => v.eta * v.PIT / (1 - v.eta), T`P_{\mathrm{hp}}=\dfrac{\eta P_{\mathrm{IT}}}{1-\eta}`, 'eta*PIT/(1-eta)'),
        expr('mu2', T`\mu_2^*`, ['alpha', 'c', 'P0', 'Tin', 'k', 'eta'], 1.5, base,
          (v) => v.alpha / v.c + Math.sqrt((v.alpha * v.P0 + v.alpha ** 2 * v.Tin) / ((1 - v.eta) * v.c * v.k)),
          T`\mu_2^*=\dfrac{\alpha}{c}+\sqrt{\dfrac{\alpha P_0+\alpha^2T_{\mathrm{in}}}{(1-\eta)ck}}`, 'alpha/c+sqrt((alpha*P0+alpha^2*Tin)/((1-eta)*c*k))'),
        expr('mu0', T`\mu_0`, ['mu2', 'Tout', 'Tin', 'Tsup', 'Tret', 'eta'], 1,
          () => ({ mu2: rnd(0.1, 2), Tout: rnd(310, 340), Tin: rnd(285, 300), Tsup: rnd(345, 370), Tret: rnd(300, 330), eta: rnd(0.1, 0.6) }),
          (v) => v.mu2 * (v.Tout - v.Tin) / ((1 - v.eta) * (v.Tsup - v.Tret)),
          T`\mu_0=\dfrac{\mu_2^*(T_{\mathrm{out}}-T_{\mathrm{in}})}{(1-\eta)(T_{\mathrm{sup}}-T_{\mathrm{ret}})}`, 'mu2*(Tout-Tin)/((1-eta)*(Tsup-Tret))', {
            help: T`$\mu_2^*$ — mu2 деп жаз.`,
            traps: [{ f: (v) => v.mu2 * (v.Tout - v.Tin) / (v.Tsup - v.Tret), msg: T`Бұл — ресми шешімдегі (12)-формула, онда $(1-\eta)$ көбейткіші жоғалған. Жылу сорғысы желіге серверден алғанынан көп жылу береді: $Q_{\mathrm{out}}=\dfrac{Q_{\mathrm{in}}}{1-\eta}$.` }],
          }),
      ];
    })(),
    self: [],
    analysis: [
      T`2.1–2.2. Жылу балансы: $P_{\mathrm{cool}}=c\mu(T_{\mathrm{out}}-T_{\mathrm{in}})=P_0+\alpha T_{\mathrm{out}}$ ⇒ $T_{\mathrm{out}}=\dfrac{P_0+c\mu T_{\mathrm{in}}}{c\mu-\alpha}$.`,
      T`2.3. Бөлім оң болуы керек, әйтпесе су жылуды әкетіп үлгермейді де, $T_{\mathrm{out}}\to\infty$: $\mu>\dfrac{\alpha}{c}$.`,
      T`2.4. $P_{\mathrm{total},1}=P_0+\alpha T_{\mathrm{out}}+k\mu=P_0+\alpha T_{\mathrm{in}}+\dfrac{\alpha(P_0+\alpha T_{\mathrm{in}})}{c\mu-\alpha}+k\mu$. Туынды нөлге тең: $k=\dfrac{c\alpha(P_0+\alpha T_{\mathrm{in}})}{(c\mu-\alpha)^2}$ ⇒ $\mu_1^*=\dfrac{\alpha}{c}+\sqrt{\dfrac{\alpha P_0+\alpha^2T_{\mathrm{in}}}{ck}}$.`,
      T`2.5–2.7. Энергияның сақталуы: $A=Q_{\mathrm{out}}-Q_{\mathrm{in}}$. ПӘК $\eta=\dfrac{A}{Q_{\mathrm{out}}}=\dfrac{A}{A+Q_{\mathrm{in}}}$ ⇒ $A=\dfrac{\eta Q_{\mathrm{in}}}{1-\eta}$. Уақыт бірлігінде $Q_{\mathrm{in}}$ — серверлердің қуаты: $P_{\mathrm{hp}}=\dfrac{\eta P_{\mathrm{IT}}}{1-\eta}$.`,
      T`2.8. $P_{\mathrm{total},2}=P_{\mathrm{IT}}+\dfrac{\eta P_{\mathrm{IT}}}{1-\eta}+k\mu=\dfrac{P_{\mathrm{IT}}}{1-\eta}+k\mu$ — бұл 2.4-тегі функция, тек $k$ орнына $k(1-\eta)$ тұр: $\mu_2^*=\dfrac{\alpha}{c}+\sqrt{\dfrac{\alpha P_0+\alpha^2T_{\mathrm{in}}}{(1-\eta)ck}}$.`,
      T`2.9. Желіге берілетін жылу $Q_{\mathrm{out}}=\dfrac{Q_{\mathrm{in}}}{1-\eta}$: $c\mu_2^*(T_{\mathrm{out}}-T_{\mathrm{in}})=(1-\eta)c\mu_0(T_{\mathrm{sup}}-T_{\mathrm{ret}})$ ⇒ $\mu_0=\dfrac{\mu_2^*(T_{\mathrm{out}}-T_{\mathrm{in}})}{(1-\eta)(T_{\mathrm{sup}}-T_{\mathrm{ret}})}$.`,
    ],
    note: T`Ресми шешімнің (12)-формуласында көбейткіш жоғалған: алдыңғы жолда дұрыс жазылған $c\mu_2^*(T_{\mathrm{out}}-T_{\mathrm{in}})=(1-\eta)c\mu_0(T_{\mathrm{sup}}-T_{\mathrm{ret}})$ теңдеуінен $\mu_0=\dfrac{\mu_2^*(T_{\mathrm{out}}-T_{\mathrm{in}})}{(1-\eta)(T_{\mathrm{sup}}-T_{\mathrm{ret}})}$ шығады, ал ресми жауапта $(1-\eta)$ жоқ. Физикалық тұрғыдан да желіге берілетін жылу $Q_{\mathrm{out}}=Q_{\mathrm{in}}+A$ серверден алынған жылудан көп. (2.9-шартындағы шамалар тізімінде де $\eta$ көрсетілмеген — шарттағы олқылық.) Сайт $(1-\eta)$ көбейткіші бар жауапты қабылдайды.`,
    mistake: T`Жылу сорғысының ПӘК-ін $\eta=A/Q_{\mathrm{in}}$ деп алу. Шарт бойынша ол кері циклмен жұмыс істейтін жылу машинасы: $\eta=A/Q_{\mathrm{out}}$.`,
  },
  {
    n: '3', pts: 10, t: 'Fill-n-Drill (резеңке баулы теннис жаттықтырғышы)',
    hint: T`Аударылу — $O$ қырына қатысты күш моменттерінің теңдігі; сырғанау — горизонталь күш пен $\mu N$ үйкелістің теңдігі. Доп баудың ең үлкен созылуында болғанда энергияның сақталу заңын және бау бойындағы Ньютонның екінші заңын ($\frac{mv^2}{l}=mg\cos\beta+F$) жаз.`,
    answers: [
      expr('beta', T`\beta`, ['M', 'g', 'k', 'l', 'l0'], 0.6, () => { const l0 = rnd(2, 5); return { M: rnd(0.2, 0.6), g: rnd(9, 10), k: rnd(1, 3), l0, l: l0 + rnd(4, 8) }; },
        (v) => Math.acos(v.M * v.g / (2 * v.k * (v.l - v.l0))), T`\beta=\arccos\dfrac{Mg}{2k(l-l_0)}`, 'arccos(M*g/(2k(l-l0)))'),
      expr('v0', T`v_0\ (\text{аударылу})`, ['k', 'm', 'l', 'l0', 'M', 'g', 'H'], 1.8,
        () => { const l0 = rnd(2, 5); return { k: rnd(0.3, 1), m: rnd(0.03, 0.1), l0, l: l0 + rnd(3, 8), M: rnd(0.3, 1), g: rnd(9, 10), H: rnd(0.5, 1.5) }; },
        (v) => Math.sqrt(v.k / v.m * (v.l - v.l0) * (2 * v.l - v.l0) + 3 * v.M * v.g ** 2 * v.l / (2 * v.k * (v.l - v.l0)) - 2 * v.g * v.H),
        T`v_0=\sqrt{\dfrac{k}{m}(l-l_0)(2l-l_0)+\dfrac{3Mg^2l}{2k(l-l_0)}-2gH}`, 'sqrt(k/m*(l-l0)(2l-l0)+3M*g^2*l/(2k(l-l0))-2g*H)'),
      num('betan', T`\beta\ (\text{сан})`, '°', 11.19, 0.3, T`\beta\approx11{,}2^\circ`),
      num('v0n', T`v_0\ (\text{сан})`, 'м/с', 33.36, 0.3, T`v_0\approx33{,}4\ \text{м/с}`),
      expr('phi', T`\varphi`, ['mu', 'M', 'g', 'k', 'l', 'l0'], 2, () => { const l0 = rnd(2, 5); return { mu: rnd(0.2, 0.8), M: rnd(0.1, 0.4), g: rnd(9, 10), k: rnd(1, 3), l0, l: l0 + rnd(4, 8) }; },
        (v) => Math.asin(v.mu * v.M * v.g / (Math.sqrt(1 + v.mu ** 2) * v.k * (v.l - v.l0))) - Math.atan(v.mu),
        T`\varphi=\arcsin\dfrac{\mu Mg}{\sqrt{1+\mu^2}\,k(l-l_0)}-\arctan\mu`, 'arcsin(mu*M*g/(sqrt(1+mu^2)*k(l-l0)))-arctan(mu)'),
      expr('v0b', T`v_0\ (\text{сырғанау})`, ['g', 'l', 'phi', 'k', 'm', 'l0', 'H'], 1.8,
        () => { const l0 = rnd(2, 5); return { g: rnd(9, 10), l0, l: l0 + rnd(3, 8), phi: rnd(0.2, 1.2), k: rnd(0.3, 1), m: rnd(0.03, 0.1), H: rnd(0.5, 1.5) }; },
        (v) => Math.sqrt(3 * v.g * v.l * Math.cos(v.phi) + v.k / v.m * (v.l - v.l0) * (2 * v.l - v.l0) - 2 * v.g * v.H),
        T`v_0=\sqrt{3gl\cos\varphi+\dfrac{k}{m}(l-l_0)(2l-l_0)-2gH}`, 'sqrt(3g*l*cos(phi)+k/m*(l-l0)(2l-l0)-2g*H)'),
      num('phin', T`\varphi\ (\text{сан})`, '°', 34.77, 0.3, T`\varphi\approx34{,}8^\circ`),
      num('v0bn', T`v_0\ (\text{сан})`, 'м/с', 32.65, 0.3, T`v_0\approx32{,}6\ \text{м/с}`),
      expr('lmax', 'l', ['l0', 'm', 'g', 'H', 'h', 'k', 'v0'], 2,
        () => ({ l0: rnd(2, 5), m: rnd(0.03, 0.1), g: rnd(9, 10), H: rnd(0.8, 1.5), h: rnd(0.3, 0.8), k: rnd(0.3, 1), v0: rnd(20, 50) }),
        (v) => v.l0 / 4 * (3 + Math.sqrt(1 + 8 * v.m * v.g * (2 * v.H - 3 * v.h) / (v.k * v.l0 ** 2) + 8 * v.m * v.v0 ** 2 / (v.k * v.l0 ** 2))),
        T`l=\dfrac{l_0}{4}\left(3+\sqrt{1+\dfrac{8mg(2H-3h)}{kl_0^2}+\dfrac{8mv_0^2}{kl_0^2}}\right)`, 'l0/4*(3+sqrt(1+8m*g*(2H-3h)/(k*l0^2)+8m*v0^2/(k*l0^2)))'),
      num('dx', T`\Delta x`, 'м', 13.77, 0.6, T`\Delta x=\sqrt{l^2-h^2}\approx13{,}8\ \text{м}`),
    ],
    self: [],
    analysis: [
      T`3.1. Баудың керілуі $F=k(l-l_0)$. $O$ нүктесіне қатысты моменттер ($b\ll d$): $F\cos\beta\cdot d=Mg\dfrac{d}{2}$ ⇒ $\beta=\arccos\dfrac{Mg}{2k(l-l_0)}$.`,
      T`3.2. Энергия: $mgH+\dfrac{mv_0^2}{2}=mgl\cos\beta+\dfrac{mv_1^2}{2}+\dfrac{k(l-l_0)^2}{2}$. Ең алыс нүктеде доп бекіту нүктесін айнала қозғалады деп алынады: $\dfrac{mv_1^2}{l}=mg\cos\beta+k(l-l_0)$.`,
      T`3.3. Екеуін біріктіріп, $\cos\beta$-ны 3.1-ден қойсақ: $v_0=\sqrt{\dfrac{k}{m}(l-l_0)(2l-l_0)+\dfrac{3Mg^2l}{2k(l-l_0)}-2gH}$. Сандар: $\beta\approx11{,}2^\circ$, $v_0\approx33{,}4$ м/с (≈ 120 км/сағ).`,
      T`3.4. Сырғанау: $N=Mg-F\cos\varphi$, $F\sin\varphi=\mu N$ ⇒ $\sin\varphi+\mu\cos\varphi=\dfrac{\mu Mg}{k(l-l_0)}$. Нұсқаудағы түрлендіру: $\sqrt{1+\mu^2}\sin(\varphi+\theta)$, $\theta=\arctan\mu$ ⇒ $\varphi=\arcsin\dfrac{\mu Mg}{\sqrt{1+\mu^2}\,k(l-l_0)}-\arctan\mu$.`,
      T`3.5–3.6. 3.2-ге ұқсас: $v_0=\sqrt{3gl\cos\varphi+\dfrac{k}{m}(l-l_0)(2l-l_0)-2gH}$. Сандар: $\varphi\approx34{,}8^\circ$, $v_0\approx32{,}6$ м/с.`,
      T`3.7. $h=l\cos\alpha$ деп, энергия мен бау бойындағы теңдеуден: $2l^2-3ll_0+l_0^2+\dfrac{m}{k}(3gh-v_0^2-2gH)=0$. $l>l_0$ түбірі: $l=\dfrac{l_0}{4}\left(3+\sqrt{1+\dfrac{8mg(2H-3h)}{kl_0^2}+\dfrac{8mv_0^2}{kl_0^2}}\right)$.`,
      T`3.8. Сандар: $l\approx13{,}79$ м, $\Delta x=\sqrt{l^2-h^2}\approx13{,}8$ м.`,
    ],
    note: T`Модель туралы: ресми шешім ең алыс нүктеде $\dfrac{mv^2}{l}=mg\cos\beta+F$ деп алады, яғни доп сол сәтте шеңбер бойымен қозғалады ($\ddot r=0$) деп жорамалдайды. Ең алыс нүктеде $\dot r=0$ болғанымен, $\ddot r$ жалпы жағдайда нөлге тең емес — бұл есептің жеңілдетілген моделі. Сайт ресми модельдің жауаптарын қабылдайды.`,
    mistake: T`Баудың серпімділік энергиясын $\dfrac{kl^2}{2}$ деп алу: созылу $l-l_0$, сондықтан $\dfrac{k(l-l_0)^2}{2}$.`,
  },
];

// ============================== 10-сынып ==============================
const R10 = [
  {
    n: '1A', pts: 3, t: 'Диспетчер (дыбыс графигі)',
    hint: T`Екі график бірдей, тек уақыт бойынша ығысқан: ығысу $\Delta t$ — ұшақтың $2d$ жолды ұшу уақыты. Дыбыс қаттылығы $I\propto1/r^2$: максимумнан $0{,}8$ деңгейге дейінгі уақыттар $L$ мен $d$ туралы ақпарат береді. Графиктен уақытты мұқият оқы.`,
    answers: [
      num('v', 'v', 'м/с', 297, 0.9, T`v\approx297\ \text{м/с}\approx0{,}9c`, { tol: 0.15 }),
      num('d', 'd', 'м', 200, 1, T`d\approx200\ \text{м}`, { tol: 0.15 }),
      num('L', 'L', 'м', 400, 1.1, T`L=2d\approx400\ \text{м}`, { tol: 0.15 }),
    ],
    self: [],
    analysis: [
      T`Графиктер бір-бірінен $\Delta t\approx1{,}36$ с-қа ығысқан. Микрофондар арасы $2d$, сондықтан $2d=v\Delta t$.`,
      T`Әр микрофонға ең жақын нүктеден келген дыбыс — максимум ($I=1$). Ұшақ диспетчерге ең жақын $O$ нүктесінде болғанда микрофонға дейінгі қашықтық $\sqrt{d^2+L^2}$, ал $I\propto\dfrac{1}{r^2}$: графиктердің қиылысында $\dfrac{L^2}{d^2+L^2}=0{,}8$ ⇒ $L=2d$.`,
      T`Дыбыстың кешігуіне байланысты график максимумға қатысты симметриялы емес. Қызыл графиктегі $I=0{,}8$ сол жақ нүктесінен максимумға дейін $t_1\approx0{,}53$ с, максимумнан графиктердің қиылысына дейін $t_2\approx0{,}82$ с: $t_1=\dfrac{\Delta t}{2}+\dfrac{L-\sqrt{d^2+L^2}}{c}$, $t_2=\dfrac{\Delta t}{2}+\dfrac{\sqrt{d^2+L^2}-L}{c}$.`,
      T`Айырмасы: $t_2-t_1=\dfrac{2(\sqrt5-2)d}{c}$ ⇒ $d=\dfrac{c(t_2-t_1)}{2\sqrt5-4}\approx200$ м, $L=2d\approx400$ м.`,
      T`$v=\dfrac{2d}{\Delta t}\approx3\cdot10^2$ м/с ≈ $0{,}9c$. Графиктен оқу дәлдігіне байланысты ресми бағалау ±15% ауытқуды қабылдайды — сайт та солай тексереді.`,
    ],
    mistake: 'Дыбыстың таралу уақытын ескермей, графиктің максимумын ұшақтың микрофон тұсынан өткен сәті деп алу.',
  },
  {
    n: '1B', pts: 4, t: 'Соққы плитасы',
    hint: T`Плитаның санақ жүйесіне көш: онда цилиндр плитаға $V$ жылдамдықпен келеді. Соққы кезінде плитаның $A$ қырына қатысты импульс моменті сақталады. Содан кейін үш режимді қарастыр: плитаға шыға алмайды, плитаға шығады, бірден ажырап ұшады.`,
    answers: (() => {
      const s = () => { const R = rnd(1, 2); return { R, H: R * rnd(0.05, 0.4), V: rnd(1, 10), g: rnd(9, 11) }; };
      return [
        expr('h1', T`h_{\max}\ (V\le V_1)`, ['R', 'V', 'H', 'g'], 1.4, s, (v) => v.R + v.V ** 2 / (3 * v.g) * (1 - v.H / v.R) ** 2,
          T`h_{\max}=R+\dfrac{V^2}{3g}\left(1-\dfrac{H}{R}\right)^2`, 'R+V^2/(3g)*(1-H/R)^2'),
        expr('V1', 'V_1', ['R', 'g', 'H'], 0.5, s, (v) => v.R / (v.R - v.H) * Math.sqrt(3 * v.g * v.H), T`V_1=\dfrac{R}{R-H}\sqrt{3gH}`, 'R/(R-H)*sqrt(3g*H)'),
        expr('V2', 'V_2', ['R', 'g', 'H'], 1, s, (v) => 1.5 * v.R * Math.sqrt(v.g / (v.R - v.H)), T`V_2=\dfrac32R\sqrt{\dfrac{g}{R-H}}`, '3/2*R*sqrt(g/(R-H))'),
        expr('h2', T`h_{\max}\ (V_1\le V<V_2)`, ['R', 'H'], 0.2, s, (v) => v.R + v.H, T`h_{\max}=R+H`, 'R+H'),
        expr('h3', T`h_{\max}\ (V\ge V_2)`, ['R', 'V', 'H', 'g'], 0.9, s,
          (v) => v.R + 2 * v.V ** 2 * (v.R - v.H) ** 2 * (2 * v.R * v.H - v.H ** 2) / (9 * v.g * v.R ** 4),
          T`h_{\max}=R+\dfrac{2V^2(R-H)^2(2RH-H^2)}{9gR^4}`, 'R+2V^2(R-H)^2(2R*H-H^2)/(9g*R^4)'),
      ];
    })(),
    self: [],
    analysis: [
      T`Плитаның санақ жүйесі инерциялы (плита өте массивті). $A$ қырына қатысты импульс моменті сақталады: $MV(R-H)=\dfrac{3MR^2}{2}\omega_0$ ⇒ $\omega_0=\dfrac{2V(R-H)}{3R^2}$.`,
      T`Энергияның сақталуы: $Mg(h_{\max}-R)=\dfrac12\cdot\dfrac{3MR^2}{2}\omega_0^2$ ⇒ $h_{\max}=R+\dfrac{V^2}{3g}\left(1-\dfrac{H}{R}\right)^2$.`,
      T`Плитаға шығу үшін $h_{\max}\ge R+H$: $V\ge V_1=\dfrac{R}{R-H}\sqrt{3gH}$. Сонда центр $R+H$ биіктікке көтеріледі.`,
      T`Ажырау: радиус бойынша $N=M(g\sin\alpha-\omega^2R)$. $\sin\alpha$ өседі, $\omega$ кемиді, сондықтан ажырау тек соққыдан кейін бірден мүмкін: $N(0)\le0$ ⇒ $V\ge V_2=\dfrac32R\sqrt{\dfrac{g}{R-H}}$.`,
      T`Ажыраған цилиндрдің центрі $v_0=\omega_0R$ жылдамдықпен, вертикаль құраушысы $v_{0y}=v_0\dfrac{\sqrt{2RH-H^2}}{R}$ болып ұшады: $h_{\max}=R+\dfrac{2V^2(R-H)^2(2RH-H^2)}{9gR^4}$. ($2H<\frac67R$ шарты $V_2>V_1$ болуын қамтамасыз етеді.)`,
    ],
    mistake: T`Цилиндр центрінің айналасындағы инерция моментін ($\frac12MR^2$) алу: айналу $A$ қырын айнала жүреді, Штейнер теоремасы бойынша $I_A=\frac32MR^2$.`,
  },
  {
    n: '1C', pts: 3, t: 'Кантор конденсаторы',
    hint: T`Шексіз тізбек өзіне-өзі ұқсас: бірінші конденсатордың астындағы әр тармақ — бүкіл тізбектің өзі (тек сыйымдылығы $k$ есе өзгерген). Тізбектің толық сыйымдылығы $C_x$ үшін теңдеу құр.`,
    answers: [
      expr('q1', T`q\ (k=1)`, ['C', 'V'], 1.5, () => ({ C: rnd(1, 5), V: rnd(1, 10) }), (v) => v.C * v.V / 2, T`q=\dfrac{CV}{2}`, 'C*V/2'),
      expr('qk', T`q\ (k>\tfrac12)`, ['C', 'V', 'k'], 1, () => ({ C: rnd(1, 5), V: rnd(1, 10), k: rnd(0.6, 4) }), (v) => (1 - 1 / (2 * v.k)) * v.C * v.V,
        T`q=\left(1-\dfrac{1}{2k}\right)CV`, '(1-1/(2k))*C*V'),
    ],
    self: [self('k12', 0.5, T`$k\le\frac12$ болғанда $q=0$ болатынын (физикалық мағынасы бар жалғыз түбір $C_x=0$) көрсеттім.`)],
    analysis: [
      T`Жазық конденсатор: $C=\dfrac{\varepsilon\varepsilon_0WL}{d}$. Ұзындық пен ара қашықтық 3 есе кішірейсе, сыйымдылық өзгермейді — бірінші жағдайда $k=1$.`,
      T`Тізбектің толық сыйымдылығы $C_x$ болсын. Бірінші конденсатордың астында сыйымдылықтары $kC_x$ екі параллель тармақ тұр, олар $C$-мен тізбектей: $C_x=\dfrac{C\cdot2kC_x}{C+2kC_x}$.`,
      T`Түбірлері: $C_x=0$ және $C_x=\left(1-\dfrac{1}{2k}\right)C$. $k=1$ кезінде $C_x=\dfrac C2$, ал жоғарғы пластинадағы заряд $q=C_xV=\dfrac{CV}{2}$.`,
      T`Басқа жол: зарядтың сақталуынан $q_n=2q_{n+1}$, Кирхгоф: $\dfrac{q}{C}\left(1+\dfrac1{2k}+\dfrac1{(2k)^2}+\dots\right)=V$ — геометриялық прогрессия тек $k>\frac12$ болғанда жинақталады.`,
      T`Жауап: $k>\frac12$ болса $q=\left(1-\dfrac{1}{2k}\right)CV$; $k\le\frac12$ болса $q=0$.`,
    ],
    mistake: T`$C_x=0$ түбірін бірден лақтырып тастау: $k\le\frac12$ кезінде физикалық мағынасы бар жалғыз жауап осы.`,
  },
  {
    n: '2', pts: 10, t: 'F-1 болидінің күштік қондырғысы',
    hint: T`Отто циклінде жылу тек изохоралық процестерде беріледі және алынады; адиабата: $TV^{\gamma-1}=\mathrm{const}$. Қуаттан бір цилиндрдің бір циклдегі жұмысына көш: 6 цилиндр, секундына $f$ цикл. Стержень қатты: екі ұшының жылдамдықтарының стержень бағытындағы проекциялары тең.`,
    answers: (() => {
      const e = () => ({ eps: rnd(2, 20), gamma: rnd(1.2, 1.7) });
      const w = () => ({ omega: rnd(0.5, 3), D: rnd(0.05, 0.3), t: rnd(0, 5) });
      const S = (v) => Math.sqrt(16 - Math.sin(v.omega * v.t) ** 2);
      return [
        expr('eta', T`\eta(\varepsilon)`, ['eps', 'gamma'], 1.1, e, (v) => 1 - 1 / v.eps ** (v.gamma - 1), T`\eta=1-\dfrac{1}{\varepsilon^{\gamma-1}}`, '1-1/eps^(gamma-1)'),
        expr('deta', T`\dfrac{d\eta}{d\varepsilon}`, ['eps', 'gamma'], 0.3, e, (v) => (v.gamma - 1) / v.eps ** v.gamma, T`\dfrac{d\eta}{d\varepsilon}=\dfrac{\gamma-1}{\varepsilon^{\gamma}}`, '(gamma-1)/eps^gamma'),
        num('etan', T`\eta\ (\varepsilon=16)`, '', 0.670, 0.2, T`\eta\approx0{,}67`),
        num('T2', 'T_2', 'К', 909.4, 0.3, T`T_2=T_0\varepsilon^{\gamma-1}\approx909\ \text{К}`),
        num('Q', 'Q_+', 'Дж', 777.4, 0.6, T`Q_+=\dfrac{N}{6\eta f}\approx777{,}5\ \text{Дж}`),
        num('T3', 'T_3', 'К', 4373, 0.8, T`T_3\approx4373\ \text{К}`),
        num('etaK', T`\eta_K`, '', 0.931, 0.3, T`\eta_K=1-\dfrac{T_0}{T_3}\approx0{,}93`),
        num('epsp', T`\varepsilon'`, '', 17.48, 1.5, T`\varepsilon'=\dfrac{\varepsilon-1}{1-(\varepsilon-1)\alpha\lambda(T_r-T_0)}+1\approx17{,}48`, { tol: 0.003 }),
        num('dN', T`\Delta N`, 'а.к.', 14.6, 0.7, T`\Delta N\approx14{,}6\ \text{а.к.}`, { tol: 0.03 }),
        expr('v', 'v(t)', ['omega', 'D', 't'], 1.1, w, (v) => v.omega * v.D / 2 * Math.sin(v.omega * v.t) * (1 + Math.cos(v.omega * v.t) / S(v)),
          T`v=\omega\dfrac{D}{2}\sin\omega t\left(1+\dfrac{\cos\omega t}{\sqrt{16-\sin^2\omega t}}\right)`, 'omega*D/2*sin(omega*t)*(1+cos(omega*t)/sqrt(16-sin(omega*t)^2))'),
        expr('a', 'a(t)', ['omega', 'D', 't'], 0.6, w,
          (v) => v.omega ** 2 * v.D / 2 * (Math.cos(v.omega * v.t) + Math.cos(2 * v.omega * v.t) / S(v) + Math.sin(2 * v.omega * v.t) ** 2 / (4 * S(v) ** 3)),
          T`a=\omega^2\dfrac{D}{2}\left(\cos\omega t+\dfrac{\cos2\omega t}{\sqrt{16-\sin^2\omega t}}+\dfrac{\sin^22\omega t}{4(16-\sin^2\omega t)^{3/2}}\right)`,
          'omega^2*D/2*(cos(omega*t)+cos(2omega*t)/sqrt(16-sin(omega*t)^2)+sin(2omega*t)^2/(4(16-sin(omega*t)^2)^(3/2)))', {
            traps: [{ f: (v) => v.omega ** 2 * v.D / 2 * (Math.cos(v.omega * v.t) + Math.cos(2 * v.omega * v.t) / S(v) + Math.sin(2 * v.omega * v.t) * Math.sin(v.omega * v.t) / (2 * S(v) ** 3)),
              msg: T`Бұл — ресми шешімдегі (28)-формула; оның соңғы мүшесінде $\cos\omega t$ көбейткіші жоғалған. (27)-ні тікелей дифференциалдап тексер.` }],
          }),
        num('nud', T`\dot\nu`, 'моль/с', 12.96, 0.4, T`\dot\nu=\dfrac{6fp_0V_0}{RT_0}\approx13{,}0\ \text{моль/с}`),
        expr('Ud', T`\dot U`, ['nud', 'R', 'dT', 'gamma'], 0.2, () => ({ nud: rnd(1, 20), R: rnd(8, 9), dT: rnd(100, 400), gamma: rnd(1.2, 1.7) }),
          (v) => v.nud * v.R * v.dT / (v.gamma - 1), T`\dot U=\dot\nu C_V\Delta T=\dfrac{\dot\nu R\Delta T}{\gamma-1}`, 'nud*R*dT/(gamma-1)',
          { help: T`$\dot\nu$ — nud, $\Delta T$ — dT деп жаз (модулін).` }),
        expr('Ad', T`\dot A`, ['nud', 'R', 'dT', 'gamma'], 0.6, () => ({ nud: rnd(1, 20), R: rnd(8, 9), dT: rnd(100, 400), gamma: rnd(1.2, 1.7) }),
          (v) => v.nud * v.R * v.dT, T`\dot A=\dot\nu R\Delta T`, 'nud*R*dT'),
        num('W', T`\dot W`, 'а.к.', 158.9, 0.4, T`\dot W=\dfrac{\gamma}{\gamma-1}\dot\nu R\Delta T\approx160\ \text{а.к.}`),
      ];
    })(),
    self: [
      self('graph', 0.5, 'Отто циклінің графигін салдым: сору (0→1), адиабаталық сығылу (1→2), изохоралық қыздыру (2→3), адиабаталық ұлғаю (3→4), изохоралық салқындау (4→1), шығару (1→0).'),
      self('etagraph', 0.4, T`$\eta(\varepsilon)$ графигі: $\eta(1)=0$ нүктесінен өседі, жоғары қарай дөңес, $\varepsilon\to\infty$ кезінде $\eta\to1$ асимптотасына жақындайды.`),
    ],
    analysis: [
      T`2.2. $Q_+=\nu C_V(T_3-T_2)$, $Q_-=\nu C_V(T_4-T_1)$, адиабаталардан $T_2=T_1\varepsilon^{\gamma-1}$, $T_3=T_4\varepsilon^{\gamma-1}$ ⇒ $\eta=1-\dfrac{1}{\varepsilon^{\gamma-1}}$.`,
      T`2.3–2.4. $\dfrac{d\eta}{d\varepsilon}=\dfrac{\gamma-1}{\varepsilon^{\gamma}}>0$: ПӘК сығылу дәрежесімен өседі, бірақ баяулай. $\varepsilon=16$: $\eta\approx0{,}67$.`,
      T`2.5–2.7. $T_2=T_0\varepsilon^{\gamma-1}\approx909$ К. Бір цилиндрдің бір циклдегі жұмысы $A=\dfrac{N}{6f}$ ($f=200$ айн/с), $Q_+=\dfrac{A}{\eta}\approx777{,}5$ Дж. $\nu=\dfrac{p_0V_0}{RT_0}$, $C_V=\dfrac{R}{\gamma-1}$ ⇒ $T_3=T_2+\dfrac{(\gamma-1)T_0Q_+}{p_0V_0}\approx4373$ К.`,
      T`2.8. Карно циклі: $\eta_K=1-\dfrac{T_0}{T_3}\approx0{,}93$ — Отто циклінен едәуір жоғары.`,
      T`2.9–2.10. $\varepsilon=\dfrac{d+D}{d}$; стержень $\delta l=\alpha l(T_r-T_0)$-ға ұзарса, $\dfrac{1}{\varepsilon'-1}=\dfrac{1}{\varepsilon-1}-\alpha\lambda(T_r-T_0)$ ⇒ $\varepsilon'\approx17{,}48$. Отыннан алынатын жылу өзгермейді: $\Delta N=N\left(\dfrac{\eta'}{\eta}-1\right)\approx14{,}6$ а.к.`,
      T`2.11–2.12. $u=\omega\dfrac D2$, $\dfrac D2\sin\varphi=l\sin\theta$, проекциялар теңдігі $v\cos\theta=u\sin(\varphi+\theta)$ ⇒ $v=\omega\dfrac D2\sin\omega t\left(1+\dfrac{\cos\omega t}{\sqrt{16-\sin^2\omega t}}\right)$. Уақыт бойынша туынды: $a=\omega^2\dfrac D2\left(\cos\omega t+\dfrac{\cos2\omega t}{\sqrt{16-\sin^2\omega t}}+\dfrac{\sin^22\omega t}{4(16-\sin^2\omega t)^{3/2}}\right)$.`,
      T`2.13–2.16. $\dot\nu=\dfrac{6fp_0V_0}{RT_0}\approx13{,}0$ моль/с. Ішкі энергияның өзгерісі $\dot U=\dot\nu C_V\Delta T$, газды итеру жұмысы $\dot A=\dot\nu R\Delta T$; барлығы $\dot W=\dfrac{\gamma}{\gamma-1}\dot\nu R\Delta T\approx1{,}2\cdot10^5$ Вт ≈ 160 а.к.`,
    ],
    note: T`Ресми шешімнің (28)-формуласында (поршень үдеуі) соңғы мүше қате: $\dfrac{\sin2\omega t\cdot\sin\omega t}{2(16-\sin^2\omega t)^{3/2}}$ емес, $\dfrac{\sin^22\omega t}{4(16-\sin^2\omega t)^{3/2}}$ болуы керек ($\cos\omega t$ көбейткіші жоғалған). Мұны (27)-ні тікелей дифференциалдап тексеруге болады: мысалы, $\omega t=1{,}11$ кезінде ресми формула ≈1%-ға ауытқиды. (19)-формулада таңба қатесі бар: $\dfrac{1}{\varepsilon-1}-\dfrac{\delta l}{D}=\dfrac{1}{\varepsilon'-1}$ (ресми (21) жауабы дұрыс). Сайт дұрыс өрнектерді қабылдайды.`,
    mistake: 'Қуатты 6 цилиндрге бөлуді ұмыту: бір айналымда әр цилиндрде бір цикл болады (ресми бағалауда −0,2 ұпай).',
  },
  {
    n: '3', pts: 10, t: 'Протожұлдыз',
    hint: T`Параллакс: жарты жылда Жер $2R_E$-ге ығысады. Джинс массасы — $U=|E_G|$ шарты. Еркін түсу уақытын Кеплердің үшінші заңымен (өте созылған эллипс, $a=r_0/2$) табуға болады. Вириал теоремасы: $2U+E_G=0$, сондықтан толық энергия $E=-U$.`,
    answers: [
      num('d', 'd', 'жарық жылы', 98.06, 0.8, T`d\approx\dfrac{2R_E}{\Delta\varphi}\approx98\ \text{жарық жылы}`),
      expr('U', 'U', ['n', 'R', 'k', 'T'], 0.7, () => ({ n: rnd(1, 5), R: rnd(1, 5), k: rnd(1, 5), T: rnd(1, 5) }), (v) => 2 * Math.PI * v.n * v.R ** 3 * v.k * v.T,
        T`U=\tfrac32NkT=2\pi nR^3kT`, '2pi*n*R^3*k*T'),
      expr('EG', 'E_G', ['G', 'M', 'R'], 0.4, () => ({ G: rnd(1, 5), M: rnd(1, 5), R: rnd(1, 5) }), (v) => -0.6 * v.G * v.M ** 2 / v.R, T`E_G=-\dfrac35\dfrac{GM^2}{R}`, '-3/5*G*M^2/R'),
      num('MJ', 'M_J', T`M_⊙`, 13.02, 1.2, T`M_J=\dfrac{5kT}{4Gm^2}\sqrt{\dfrac{15kT}{2\pi nG}}\approx13M_\odot`, { tol: 0.03 }),
      expr('t0', 't_0', ['G', 'm', 'n'], 1.8, () => ({ G: rnd(1, 5), m: rnd(1, 5), n: rnd(1, 5) }), (v) => Math.sqrt(3 * Math.PI / (32 * v.G * v.m * v.n)),
        T`t_0=\sqrt{\dfrac{3\pi}{32Gmn}}`, 'sqrt(3pi/(32G*m*n))'),
      num('t0n', T`t_0\ (\text{сан})`, 'с', 5.765e13, 0.2, T`t_0\approx5{,}77\cdot10^{13}\ \text{с}\approx1{,}8\ \text{млн жыл}`),
      expr('C', 'C', ['M', 'k', 'm'], 0.6, () => ({ M: rnd(1, 5), k: rnd(1, 5), m: rnd(1, 5) }), (v) => -1.5 * v.M * v.k / v.m, T`C=-\dfrac{3Mk}{2m}`, '-3M*k/(2m)'),
      expr('dT', T`\Delta T`, ['G', 'M', 'm', 'k', 'R'], 0.7, () => ({ G: rnd(1, 5), M: rnd(1, 5), m: rnd(1, 5), k: rnd(1, 5), R: rnd(1, 5) }),
        (v) => v.G * v.M * v.m / (5 * v.k * v.R), T`\Delta T=\dfrac{GMm}{5kR}`, 'G*M*m/(5k*R)'),
      expr('dE', T`\Delta E`, ['M', 'm', 'epsD', 'epsI'], 1.2, () => ({ M: rnd(1, 5), m: rnd(1, 5), epsD: rnd(1, 5), epsI: rnd(1, 5) }),
        (v) => v.M * (v.epsD + 2 * v.epsI) / v.m, T`\Delta E=\dfrac{M}{m}(\epsilon_D+2\epsilon_I)`, 'M/m*(epsD+2epsI)',
        { help: T`$m_H=m/2$; $\epsilon_D$ — epsD, $\epsilon_I$ — epsI деп жаз.` }),
      expr('T0', 'T_0', ['epsD', 'epsI', 'k'], 0.9, () => ({ epsD: rnd(1, 5), epsI: rnd(1, 5), k: rnd(1, 5) }), (v) => (v.epsD + 2 * v.epsI) / (12 * v.k),
        T`T_0=\dfrac{\epsilon_D+2\epsilon_I}{12k}`, '(epsD+2epsI)/(12k)'),
      num('T0n', T`T_0\ (\text{сан})`, 'К', 3.063e4, 0.3, T`T_0\approx3{,}06\cdot10^4\ \text{К}`, {
        trap: { value: 3.68e5, msg: T`Бұл — ресми шешімдегі сан, бірақ ол (28)-формуладағы 12-ге бөлінбей есептелген: $\dfrac{\epsilon_D+2\epsilon_I}{k}$. Формула бойынша $T_0\approx3{,}06\cdot10^4$ К.` },
      }),
      expr('tKG', T`t_{\text{КГ}}`, ['G', 'M', 'L', 'R'], 0.9, () => ({ G: rnd(1, 5), M: rnd(1, 5), L: rnd(1, 5), R: rnd(1, 5) }),
        (v) => v.G * v.M ** 2 / (2 * v.L * v.R), T`t_{\text{КГ}}=\dfrac{GM_\odot^2}{2L_\odot R_\odot}`, 'G*M^2/(2L*R)', { help: T`Мұнда $M=M_\odot$, $R=R_\odot$, $L=L_\odot$.` }),
      num('tKGn', T`t_{\text{КГ}}\ (\text{сан})`, 'млн жыл', 15.2, 0.3, T`t_{\text{КГ}}\approx4{,}8\cdot10^{14}\ \text{с}\approx15\ \text{млн жыл}`, { tol: 0.03 }),
    ],
    self: [],
    analysis: [
      T`3.1. $d\approx\dfrac{2R_E}{\Delta\varphi}$, $\Delta\varphi=66{,}7\cdot10^{-3}\cdot\dfrac{1}{3600}\cdot\dfrac{\pi}{180}$ рад ⇒ $d\approx9{,}28\cdot10^{17}$ м ≈ 98 жарық жылы.`,
      T`3.2–3.3. $N=n\cdot\frac43\pi R^3$, әр молекулада тек ілгерілемелі еркіндік дәрежелері: $U=\frac32NkT=2\pi nR^3kT$. Өлшемділік бойынша $E_G=-f\dfrac{GM^2}{R}$, біртекті шар үшін $f=\frac35$.`,
      T`3.4. $M=mN$, $U=|E_G|$ ⇒ $M_J=\dfrac{5kT}{4Gm^2}\sqrt{\dfrac{15kT}{2\pi nG}}\approx2{,}6\cdot10^{31}$ кг $\approx13M_\odot$.`,
      T`3.5. Радиусы $r_0$ қабықшаның ішіндегі масса $m(r_0)=M\dfrac{r_0^3}{R^3}$ сығылу кезінде өзгермейді. Кеплер: $\dfrac{T^2}{a^3}=\dfrac{4\pi^2}{Gm(r_0)}$, $a=\dfrac{r_0}{2}$, $t_0=\dfrac T2$ ⇒ $t_0=\sqrt{\dfrac{3\pi}{32Gmn}}\approx5{,}77\cdot10^{13}$ с ≈ 1,8 млн жыл. $r_0$ қысқарады — уақыт барлық бөлшек үшін бірдей.`,
      T`3.6. Вириал теоремасынан $E=-U=-\dfrac{3M}{2m}kT$ ⇒ $C=-\dfrac{3Mk}{2m}$ — жылу сыйымдылығы теріс! $R\to R/2$ кезінде $\Delta E_G=-\dfrac35\dfrac{GM^2}{R}$, $\Delta U=-\frac12\Delta E_G$ ⇒ $\Delta T=\dfrac{GMm}{5kR}$.`,
      T`3.7–3.8. $N_{H_2}=\dfrac Mm$, $N_H=2N_{H_2}$: $\Delta E=\dfrac Mm(\epsilon_D+2\epsilon_I)$. Ресми модель бойынша $\Delta E=2\Delta U$, ал соңында $2N_H=4N_{H_2}$ бөлшек (протондар мен электрондар): $\Delta U=\frac32\cdot4N_{H_2}kT_0$ ⇒ $T_0=\dfrac{\epsilon_D+2\epsilon_I}{12k}\approx3{,}1\cdot10^4$ К — бұлттың өлшеміне тәуелсіз.`,
      T`3.9. $U=-\frac12E_G=\dfrac{GM_\odot^2}{2R_\odot}$ ($f\approx1$), $U=L_\odot t_{\text{КГ}}$ ⇒ $t_{\text{КГ}}=\dfrac{GM_\odot^2}{2L_\odot R_\odot}\approx4{,}8\cdot10^{14}$ с ≈ 15 млн жыл — Күннің жасынан (≈4,6 млрд жыл) әлдеқайда аз: Күнді термоядролық синтез қоректендіреді.`,
    ],
    note: T`Ресми шешімнің (28)-формуласы дұрыс, бірақ оның сандық мәні қате есептелген: $T_0=\dfrac{\epsilon_D+2\epsilon_I}{12k}=\dfrac{(4{,}5+27{,}2)\cdot1{,}6\cdot10^{-19}}{12\cdot1{,}38\cdot10^{-23}}\approx3{,}06\cdot10^{4}$ К. Ресми $3{,}68\cdot10^5$ К — 12-ге бөлу ұмытылған мән ($\dfrac{\epsilon_D+2\epsilon_I}{k}$). Сайт $3{,}06\cdot10^4$ К жауабын қабылдайды.`,
    mistake: 'Сығылу кезінде жұлдыз суиды деп ойлау: вириал теоремасы бойынша босаған гравитациялық энергияның жартысы жылуға айналады — жұлдыз сығылған сайын қызады (жылу сыйымдылығы теріс).',
  },
];

// ============================== 11-сынып ==============================
const R11 = [
  {
    n: '1A', pts: 3.5, t: 'Үйкеліс арқылы дәнекерлеу',
    hint: T`Үйкеліс қуатын сақиналар бойынша интегралда: $dP=\mu p\,dS\cdot\omega r$. Жылу екі цилиндр бойымен тарайды және бүйір беттен ауаға беріледі — жұқа диск үшін жылу балансын жазсаң, $T(x)$ үшін «тербеліс теңдеуіне» ұқсас, бірақ таңбасы басқа теңдеу шығады.`,
    answers: [
      expr('w', T`\omega`, ['mu', 'p', 'R', 'kappa', 'alpha', 'Ts', 'T0'], 3.3,
        () => { const T0 = rnd(250, 320); return { mu: rnd(0.2, 0.8), p: rnd(1e6, 5e7), R: rnd(0.005, 0.03), kappa: rnd(10, 50), alpha: rnd(50, 300), T0, Ts: T0 + rnd(500, 1500) }; },
        (v) => 3 / (v.mu * v.p * v.R) * Math.sqrt(2 * v.kappa * v.alpha / v.R) * (v.Ts - v.T0),
        T`\omega=\dfrac{3}{\mu pR}\sqrt{\dfrac{2\kappa\alpha}{R}}\,(T^*-T_0)`, '3/(mu*p*R)*sqrt(2kappa*alpha/R)*(Ts-T0)', { help: T`Балқу температурасы $T^*$ — Ts деп жаз.` }),
      num('wn', T`\omega\ (\text{сан})`, 'рад/с', 50.31, 0.2, T`\omega\approx50\ \text{рад/с}`),
    ],
    self: [],
    analysis: [
      T`$dP=\mu p\cdot2\pi r\,dr\cdot\omega r$ ⇒ $P=\dfrac23\mu p\omega\pi R^3$.`,
      T`Фурье заңы $j=-\kappa\pi R^2\dfrac{dT}{dx}$ және Ньютон–Рихман заңы $dq=\alpha\cdot2\pi R\,dx\,(T-T_0)$; жұқа дискінің балансы $dj=-dq$ ⇒ $\dfrac{d^2T}{dx^2}=\dfrac{2\alpha}{\kappa R}(T-T_0)$.`,
      T`Шексіздікте өспейтін шешім: $T(x)=T_0+Ae^{-\lambda|x|}$, $\lambda=\sqrt{\dfrac{2\alpha}{\kappa R}}$.`,
      T`Әр цилиндрге қуаттың жартысы кетеді: $j(0)=\dfrac P2=\kappa\pi R^2\lambda A$, ал балқу шарты $A=T^*-T_0$.`,
      T`Нәтиже: $\omega=\dfrac{3}{\mu pR}\sqrt{\dfrac{2\kappa\alpha}{R}}\,(T^*-T_0)\approx50$ рад/с (минутына ≈ 480 айналым).`,
    ],
    note: T`Ресми жауаптың сандық мәні $51{,}0$ рад/с, ал берілген сандармен формула $\omega\approx50{,}3$ рад/с береді. Айырмасы 1,4% — дөңгелектеу деңгейінде, сайт екеуін де қабылдайды.`,
    mistake: T`Үйкеліс күшін $\mu pS$, жылдамдықты $\omega R$ деп алып, $P=\mu p\pi R^3\omega$ жазу: сырғанау жылдамдығы радиусқа тәуелді, сондықтан $\frac23$ көбейткіші шығады.`,
  },
  {
    n: '1B', pts: 3.5, t: 'Айнымалы (?) ток',
    hint: T`Қысқа импульс кезінде заряд секірмейді, ал ток $\Delta I=\dfrac{U_0\tau}{L}$-ге секіреді. Кейін контур еркін тербеледі. $T_0=2\pi\sqrt{LC}$ периодын есепте — оның $T$-мен байланысы бәрін шешеді. Ыңғайлы әдіс: $(q,\ I\sqrt{LC})$ фазалық жазықтығы.`,
    answers: [
      num('E', T`E\ (t=3T+\tau)`, 'Дж', 0, 1.1, T`E=0`),
      expr('q0', 'q_0', ['U0', 'tau', 'C', 'L'], 1.2, () => ({ U0: rnd(1, 20), tau: rnd(1e-3, 1e-2), C: rnd(1e-3, 1e-2), L: rnd(1, 10) }),
        (v) => v.U0 * v.tau * Math.sqrt(2 * v.C / v.L), T`q_0=U_0\tau\sqrt{\dfrac{2C}{L}}`, 'U0*tau*sqrt(2C/L)'),
      num('q0n', T`q_0\ (\text{сан})`, 'мКл', 2.086, 0.1, T`q_0\approx2{,}09\ \text{мКл}`),
      num('ts', T`t^*`, 'мс', 125, 0.6, T`t^*=\dfrac{T}{2}=125\ \text{мс}`),
      expr('qs', T`q^*`, ['U0', 'tau', 'C', 'L'], 0.4, () => ({ U0: rnd(1, 20), tau: rnd(1e-3, 1e-2), C: rnd(1e-3, 1e-2), L: rnd(1, 10) }),
        (v) => v.U0 * v.tau * Math.sqrt(v.C / (2 * v.L)), T`q^*=U_0\tau\sqrt{\dfrac{C}{2L}}`, 'U0*tau*sqrt(C/(2L))'),
      num('qsn', T`q^*\ (\text{сан})`, 'мКл', 1.043, 0.1, T`q^*\approx1{,}04\ \text{мКл}`),
    ],
    self: [],
    analysis: [
      T`$T_0=2\pi\sqrt{LC}\approx1{,}00$ с, яғни $T=\dfrac{T_0}{4}$: импульстер арасында контур ширек периодқа тербеледі.`,
      T`Импульс кезінде $L\dfrac{dI}{dt}+\dfrac qC=U(t)$ теңдеуін $\tau$ бойынша интегралдасақ, $\Delta I=\dfrac{U_0\tau}{L}$, ал заряд өзгермейді.`,
      T`Фазалық жазықтықта $(q,\ I\sqrt{LC})$ күй нүктесі шеңбер бойымен сағат тілімен айналады, әр импульс — тік $\Delta I\sqrt{LC}$ векторы. $(0,0)$-ден бастап төрт импульс пен үш ширек айналымнан кейін нүкте қайта $(0,0)$-ге оралады: $E(3T+\tau)=0$.`,
      T`Ең үлкен шеңбердің радиусы $\sqrt2\,\Delta I\sqrt{LC}$: $q_0=\sqrt2\,\Delta I\sqrt{LC}=U_0\tau\sqrt{\dfrac{2C}{L}}\approx2{,}09$ мКл.`,
      T`(b) Энергия өзгермеуі үшін импульс векторы $q^*$ шеңберінің $90^\circ$-тық хордасы болуы тиіс: ток $-\dfrac{\Delta I}{2}$-ден $+\dfrac{\Delta I}{2}$-ге секіреді. $(q^*,0)$ нүктесінен оған дейін $\dfrac\pi4$ доға: $t^*=\dfrac{T_0}{8}=\dfrac T2=125$ мс; $q^*=\dfrac{\Delta I\sqrt{LC}}{\sqrt2}=U_0\tau\sqrt{\dfrac{C}{2L}}\approx1{,}04$ мКл. (Бүтін периодқа кешіктіру де жарайды: $t^*=125\ \text{мс}+nT_0$.)`,
    ],
    mistake: T`Импульс кезінде конденсатор зарядталып үлгереді деп ойлау: $\tau\ll T_0$, сондықтан заряд өзгермейді, тек ток $\Delta I=\dfrac{U_0\tau}{L}$-ге өседі.`,
  },
  {
    n: '1C', pts: 3, t: 'Дыбыс интерференциясы',
    hint: 'Бұрышқа түскен толқын екі қабырғадан да шағылады: кеңістікте төрт жазық толқын қабаттасады (түскен, екі қабырғаның әрқайсысынан шағылған және екеуінен де шағылған). Қабырғада жылдамдықтың нормаль құраушысы нөлге тең.',
    answers: [
      expr('vmax', T`v_{\max}`, ['v'], 2, () => ({ v: rnd(0.1, 5) }), (v) => 2 * Math.SQRT2 * v.v, T`v_{\max}=2\sqrt2\,v`, '2sqrt(2)*v'),
    ],
    self: [self('pts', 1, T`Максимум нүктелерін таптым: $\left(\dfrac{\lambda}{2\sqrt2}n;\ \dfrac{\lambda}{2\sqrt2}m\right)$, мұндағы $n$ мен $m$-нің дәл біреуі тақ.`)],
    analysis: [
      T`$k_0=\dfrac{2\pi}{\lambda\sqrt2}=\dfrac{\pi\sqrt2}{\lambda}$. Түскен толқын: $\vec v_1=-\dfrac{v}{\sqrt2}(1;\,1)\cos(\omega t+k_0x+k_0y)$.`,
      T`Шағылған толқындар: $x=0$-ден $\vec k_2=(k_0;\,-k_0)$, $y=0$-ден $\vec k_3=(-k_0;\,k_0)$, бұрыштан $\vec k_4=(k_0;\,k_0)$; шағылғанда сәйкес жылдамдық құраушысының таңбасы ауысады.`,
      T`Қосынды: $v_x=2\sqrt2v\sin(k_0x)\cos(k_0y)\sin\omega t$, $v_y=2\sqrt2v\cos(k_0x)\sin(k_0y)\sin\omega t$ — «қос» тұрғын толқын.`,
      T`$|\vec v|^2=8v^2\sin^2\omega t\,[\sin^2k_0x\cos^2k_0y+\cos^2k_0x\sin^2k_0y]$, жақшаның ең үлкен мәні 1 ⇒ $v_{\max}=2\sqrt2\,v$.`,
      T`Максимум нүктелері: $\sin k_0x=\pm1$, $\cos k_0y=\pm1$ (немесе керісінше), яғни $\left(\dfrac{\lambda}{2\sqrt2}n;\ \dfrac{\lambda}{2\sqrt2}m\right)$, $n$ мен $m$-нің дәл біреуі тақ.`,
    ],
    mistake: 'Тек бір рет шағылған екі толқынды қосып, бұрыштан (екі қабырғадан) шағылған төртінші толқынды ұмыту.',
  },
  {
    n: '2', pts: 10, t: 'Жұлдыз тұрақтылығы',
    hint: T`Біртекті шар ішінде $g\propto r$. Гидростатикалық тепе-теңдік: дискке әсер ететін қысым айырмасы оның салмағын теңестіреді. $E_G$ мен $\langle P\rangle$ байланысын $\int4\pi r^3dP$ интегралын бөліктеп интегралдау арқылы тап. Фотон — кездейсоқ кезу: $\langle D^2\rangle=Nl^2$.`,
    answers: [
      num('d', 'd', 'жарық жылы', 98.06, 0.4, T`d\approx98\ \text{жарық жылы}`),
      expr('U', 'U', ['n', 'R', 'k', 'T'], 0.4, () => ({ n: rnd(1, 5), R: rnd(1, 5), k: rnd(1, 5), T: rnd(1, 5) }), (v) => 2 * Math.PI * v.n * v.R ** 3 * v.k * v.T,
        T`U=2\pi nR^3kT`, '2pi*n*R^3*k*T'),
      expr('g', 'g(r)', ['G', 'M', 'r', 'R'], 0.5, () => ({ G: rnd(1, 5), M: rnd(1, 5), r: rnd(0.1, 1), R: rnd(1, 5) }), (v) => v.G * v.M * v.r / v.R ** 3,
        T`g(r)=\dfrac{GMr}{R^3}`, 'G*M*r/R^3'),
      num('f', 'f', '', 0.6, 1, T`f=\dfrac35`, { tol: 0.005 }),
      num('MJ', 'M_J', T`M_⊙`, 13.02, 0.6, T`M_J\approx13M_\odot`, { tol: 0.03 }),
      expr('dP', T`\dfrac{dP}{dr}`, ['G', 'M', 'rho', 'r'], 0.7, () => ({ G: rnd(1, 5), M: rnd(1, 5), rho: rnd(1, 5), r: rnd(0.5, 3) }), (v) => -v.G * v.M * v.rho / v.r ** 2,
        T`\dfrac{dP}{dr}=-\dfrac{GM(r)\rho(r)}{r^2}`, '-G*M*rho/r^2', { help: T`$M(r)$ орнына M, $\rho(r)$ орнына rho (ρ) жаз.` }),
      num('beta', T`\beta`, '', -3, 1, T`\beta=-3`, { tol: 0.005 }),
      num('P', T`\langle P\rangle`, 'Па', 9.05e13, 0.5, T`\langle P\rangle=\dfrac{GM_\odot^2}{4\pi R_\odot^4}\approx9\cdot10^{13}\ \text{Па}`),
      num('T0', 'T_0', 'К', 4.69e6, 0.5, T`T_0=\dfrac{GM_\odot m}{3kR_\odot}\approx4{,}7\cdot10^6\ \text{К}`),
      num('Ts', 'T_s', 'К', 5835, 0.4, T`T_s=\left(\dfrac{L_\odot}{4\pi\sigma R_\odot^2}\right)^{1/4}\approx5800\ \text{К}`),
      expr('t', 't', ['R', 'c', 'l'], 1, () => ({ R: rnd(1, 5), c: rnd(1, 5), l: rnd(0.1, 1) }), (v) => v.R ** 2 / (v.c * v.l), T`t=\dfrac{R_\odot^2}{cl}`, 'R^2/(c*l)',
        { help: T`$R=R_\odot$.` }),
      num('l', 'l', 'мм', 1.666, 0.7, T`l=R_\odot\left(\dfrac{T_s}{T_0}\right)^4\approx1{,}67\ \text{мм}`, { tol: 0.03 }),
      num('tn', T`t\ (\text{сан})`, 'жыл', 30700, 0.3, T`t\approx9{,}7\cdot10^{11}\ \text{с}\approx3{,}1\cdot10^4\ \text{жыл}`, { tol: 0.03 }),
      expr('C', 'C', ['sigma', 'G', 'm', 'l', 'k'], 0.5, () => ({ sigma: rnd(1, 3), G: rnd(1, 3), m: rnd(1, 3), l: rnd(1, 3), k: rnd(1, 3) }),
        (v) => 16 * Math.PI ** 2 * v.sigma * v.G ** 4 * v.m ** 4 * v.l / (243 * v.k ** 4), T`C=\dfrac{16\pi^2\sigma G^4m^4l}{243k^4}`, '16pi^2*sigma*G^4*m^4*l/(243k^4)'),
      num('n', 'n', '', 3, 0.2, T`n=3`, { tol: 0.005 }),
      num('n2', T`n\ (\text{график})`, '', 3.95, 0.8, T`n\approx3{,}95\ \ (3{,}8\ldots4{,}1)`, { tol: 0.038 }),
    ],
    self: [self('D', 0.5, T`$\vec D=\vec l_1+\dots+\vec l_N$ және бағыттар кездейсоқ болғандықтан $\langle\vec D\rangle=0$ екенін көрсеттім.`)],
    analysis: [
      T`2.1–2.3. $d\approx\dfrac{2R_E}{\Delta\varphi}\approx98$ жарық жылы. $U=\frac32NkT=2\pi nR^3kT$. Гаусс теоремасы бойынша біртекті шар ішінде $g(r)=\dfrac{GMr}{R^3}$.`,
      T`2.4–2.5. $\varphi(r)=-\dfrac{GM(r)}{r}=-\dfrac{GMr^2}{R^3}$ потенциалында $dm=\dfrac{3Mr^2dr}{R^3}$ қабықшаларды шексіздіктен «жинау»: $E_G=\int_0^R\varphi\,dm=-\dfrac35\dfrac{GM^2}{R}$, $f=\frac35$. $U=|E_G|$ ⇒ $M_J\approx13M_\odot$.`,
      T`2.6. Диск: $P(r)S-P(r+dr)S=\rho S\,dr\,g(r)$, $g=\dfrac{GM(r)}{r^2}$ ⇒ $\dfrac{dP}{dr}=-\dfrac{GM(r)\rho(r)}{r^2}$.`,
      T`2.7. $E_G=-\int_0^{R_\odot}\dfrac{GM(r)\rho\,4\pi r^2dr}{r}=\int_0^{R_\odot}4\pi r^3dP=\int3V\,dP=3PV\Big|_0^{V_\odot}-3\int P\,dV=-3\langle P\rangle V_\odot$ ⇒ $\beta=-3$ (шекараларда $V=0$ және $P=0$).`,
      T`2.8–2.10. $f=1$: $\langle P\rangle=\dfrac{GM_\odot^2}{4\pi R_\odot^4}\approx9\cdot10^{13}$ Па. Идеал газ: $T_0=\dfrac{m\langle P\rangle V_\odot}{kM_\odot}=\dfrac{GM_\odot m}{3kR_\odot}\approx4{,}7\cdot10^6$ К. Стефан–Больцман: $T_s=\left(\dfrac{L_\odot}{4\pi\sigma R_\odot^2}\right)^{1/4}\approx5800$ К.`,
      T`2.11–2.13. $\vec D=\sum\vec l_i$, $\langle\vec D\rangle=0$; $\langle D^2\rangle=Nl^2$ (айқас мүшелердің орташасы нөл). $\langle D^2\rangle\approx R_\odot^2$ ⇒ $N=\dfrac{R_\odot^2}{l^2}$, $t=\dfrac{Nl}{c}=\dfrac{R_\odot^2}{cl}$. $L_\odot=L'_\odot\dfrac{l}{R_\odot}$ ⇒ $l=R_\odot\left(\dfrac{T_s}{T_0}\right)^4\approx1{,}7$ мм, $t\approx3\cdot10^4$ жыл.`,
      T`2.14–2.15. $T_0$-ді қойсақ: $L_\odot=\dfrac{4\pi\sigma G^4m^4l}{81k^4}\cdot\dfrac{M_\odot^4}{R_\odot^3}=\dfrac{16\pi^2\sigma G^4m^4l}{243k^4}\langle\rho\rangle M_\odot^3$ ⇒ $n=3$. Графиктегі түзудің көлбеулігі ≈ 3,95 (ресми бағалау $[3{,}8;\ 4{,}1]$ аралығын қабылдайды).`,
    ],
    mistake: T`Графиктен $n$-ді анықтағанда осьтердің логарифмдік масштабын ескермеу: көлбеулікті $\lg L$ мен $\lg M$ мәндерімен есепте.`,
  },
  {
    n: '3', pts: 10, t: 'Магниттік тізбектер мен трансформатор',
    hint: T`Магниттік тізбек — электр тізбегінің ұқсасы: $\Phi=\dfrac{\mathcal F}{R_m}$, $R_m=\dfrac{l}{\mu\mu_0S}$, тізбектей кедергілер қосылады. Шекарада $B_n$ мен $H_\tau$ сақталады. Күшті энергия градиентінен тап ($\mathcal F$ тұрақты): $F=\dfrac{dW_m}{dx}$.`,
    answers: [
      num('B', 'B', 'Тл', 1.005, 0.4, T`B=\dfrac{\mu\mu_0NI}{l}\approx1\ \text{Тл}`),
      num('Rm', 'R_m', 'Гн⁻¹', 6.333e5, 0.6, T`R_m=\dfrac{l}{\mu\mu_0\pi r^2}\approx6{,}33\cdot10^5\ \text{Гн}^{-1}`),
      num('L', 'L', 'мГн', 63.17, 0.6, T`L=\dfrac{N^2}{R_m}\approx63{,}2\ \text{мГн}`),
      num('beta', T`\beta`, '°', 89.84, 0.9, T`\tan\beta=\mu\tan\alpha,\ \beta\approx89{,}84^\circ`, { tol: 0.001 }),
      num('BB0', T`B/B_0`, '', 347.3, 0.3, T`\dfrac{B}{B_0}=\sqrt{\cos^2\alpha+\mu^2\sin^2\alpha}\approx347`),
      expr('Rm2', 'R_m', ['a', 'd', 'mu', 'mu0', 'S'], 1, () => ({ a: rnd(0.1, 0.5), d: rnd(0.001, 0.01), mu: rnd(100, 3000), mu0: rnd(1, 2), S: rnd(1, 5) }),
        (v) => (4 * v.a - v.d) / (v.mu * v.mu0 * v.S) + v.d / (v.mu0 * v.S), T`R_m=\dfrac{4a-d}{\mu\mu_0S}+\dfrac{d}{\mu_0S}`, '(4a-d)/(mu*mu0*S)+d/(mu0*S)'),
      num('dg', 'd', 'мм', 0.3998, 0.4, T`d=\dfrac{4a}{\mu+1}\approx0{,}4\ \text{мм}`),
      expr('M', 'M', ['mu', 'mu0', 'N1', 'N2', 'S', 'a'], 0.6, () => ({ mu: rnd(100, 3000), mu0: rnd(1, 2), N1: rnd(10, 100), N2: rnd(10, 100), S: rnd(1, 5), a: rnd(0.1, 0.5) }),
        (v) => v.mu * v.mu0 * v.N1 * v.N2 * v.S / (4 * v.a), T`M=\dfrac{N_1N_2}{R_m}=\dfrac{\mu\mu_0N_1N_2S}{4a}`, 'mu*mu0*N1*N2*S/(4a)'),
      expr('Rp', T`R'`, ['R', 'N1', 'N2'], 0.9, () => ({ R: rnd(1, 100), N1: rnd(10, 100), N2: rnd(10, 100) }), (v) => v.R * (v.N1 / v.N2) ** 2,
        T`R'=R\left(\dfrac{N_1}{N_2}\right)^2`, 'R*(N1/N2)^2'),
      expr('Wm', 'W_m', ['F', 'Rm'], 0.5, () => ({ F: rnd(1, 100), Rm: rnd(1, 100) }), (v) => v.F ** 2 / (2 * v.Rm), T`W_m=\dfrac{\mathcal F^2}{2R_m}`, 'F^2/(2Rm)',
        { help: T`Магниттік қозғаушы күш $\mathcal F$ — F деп жаз.` }),
      expr('IM', 'I_M', ['f', 'N', 'N0', 'I1', 'I2', 'R', 'rhom', 'l'], 1.3,
        () => ({ f: rnd(10, 100), N: rnd(5, 50), N0: rnd(100, 2000), I1: rnd(4, 6), I2: rnd(3, 4), R: rnd(50, 500), rhom: rnd(1, 9), l: rnd(0.1, 0.5) }),
        (v) => 2 * Math.PI * v.f * v.N * v.N0 * (v.I1 - v.I2) / (5 * v.R * v.rhom * v.l), T`I_M=\dfrac{2\pi fNN_0(I_1-I_2)}{5R\rho_ml}`, '2pi*f*N*N0*(I1-I2)/(5R*rhom*l)',
        { help: T`$\rho_m$ — rhom деп жаз.` }),
      num('IMn', T`I_M\ (\text{сан})`, 'мА', 1.178, 0.2, T`I_M\approx1{,}18\ \text{мА}`, {
        trap: { value: 11.8, msg: T`Бұл — ресми шешімдегі сан, бірақ ол 10 есе қате: (31)-формулаға сандарды қойсақ, $I_M=\dfrac{2\pi\cdot50\cdot10\cdot1000\cdot0{,}03}{5\cdot200\cdot4\cdot10^5\cdot0{,}2}\approx1{,}18$ мА.` },
      }),
      num('F0', T`\mathcal F_0`, 'А', 78.76, 1.5, T`\mathcal F_0=\dfrac{d-x_c}{a}\sqrt{\dfrac{2kx_c}{\mu_0\pi}}\approx78{,}8\ \text{А}\ \ (\text{қатаң талдау: }\approx97{,}8\ \text{А})`, {
        alt: [97.84],
        trap: { value: 15.75, msg: T`Бұл — ресми шешімдегі сан, бірақ (37)-формулаға сандарды қойсақ, $\mathcal F_0=\dfrac27\sqrt{\dfrac{0{,}3}{4\pi^2\cdot10^{-7}}}\approx78{,}8$ А шығады.` },
        help: 'Ампер-орам (А) бірлігімен.',
      }),
      num('IMs', T`I_M\ (\text{табалдырық})`, 'мА', 78.76, 0.2, T`I_M=\dfrac{\mathcal F_0}{N}\approx79\ \text{мА}\ \ (\text{қатаң талдау: }\approx98\ \text{мА})`, {
        alt: [97.84],
        trap: { value: 11.25, msg: 'Бұл — ресми шешімдегі сан, бірақ ол ресми 15,75 А-мен де сәйкес келмейді (15,75 А / 1000 орам = 15,75 мА). Дұрыс есептеу ≈ 79 мА береді — талдауды қара.' },
      }),
    ],
    self: [
      self('table', 0.5, T`Ұқсастық кестесін толтырдым: магнит ағыны $\Phi$ ↔ ток күші $I$; магнит өрісінің кернеулігі $\vec H$ ↔ электр өрісінің кернеулігі $\vec E$; абсолют магниттік өтімділік $\mu\mu_0$ ↔ меншікті өткізгіштік $\sigma=1/\rho$.`),
      self('cmp', 0.1, '3.10 мен 3.11 нәтижелерін салыстырып, қорытынды жасадым (талдаудағы ескертуді қара).'),
    ],
    analysis: [
      T`3.1–3.3. Ампер теоремасы: $Hl=NI$ ⇒ $B=\dfrac{\mu\mu_0NI}{l}\approx1{,}0$ Тл. $\Phi=B\pi r^2$ ⇒ $R_m=\dfrac{l}{\mu\mu_0\pi r^2}\approx6{,}33\cdot10^5$ Гн$^{-1}$. $L=\dfrac{N^2}{R_m}\approx63{,}2$ мГн.`,
      T`3.4. $B_0\cos\alpha=B\cos\beta$, $B_0\sin\alpha=\dfrac B\mu\sin\beta$ ⇒ $\tan\beta=\mu\tan\alpha$, $\beta\approx89{,}84^\circ$, $\dfrac{B}{B_0}=\sqrt{\cos^2\alpha+\mu^2\sin^2\alpha}\approx347$ — ағын темірден сыртқа іс жүзінде шықпайды.`,
      T`3.5–3.6. $H_1(4a-d)+H_2d=NI$, $B=\mu\mu_0H_1=\mu_0H_2$ ⇒ $R_m=\dfrac{4a-d}{\mu\mu_0S}+\dfrac{d}{\mu_0S}$. Тең болу шарты: $d=\dfrac{4a}{\mu+1}\approx0{,}4$ мм — 0,4 мм ауа саңылауы 80 см темірдей кедергі береді!`,
      T`3.7. $M=\dfrac{N_1N_2}{R_m}=\dfrac{\mu\mu_0N_1N_2S}{4a}$. $R_m$ аз болғандықтан $N_1I_1+N_2I_2\approx0$, ал $I_2R=\dfrac{N_2}{N_1}V$ ⇒ $R'=R\left(\dfrac{N_1}{N_2}\right)^2$.`,
      T`3.8–3.9. Ұқсастық: $\Phi\leftrightarrow I$, $\vec H\leftrightarrow\vec E$, $\mu\mu_0\leftrightarrow\sigma$. Энергия тығыздығы $w=\dfrac{B^2}{2\mu\mu_0}$ ⇒ $W_m=\dfrac{\mathcal F^2}{2R_m}=\dfrac12\Phi^2R_m$.`,
      T`3.10. «8» өзекшеде әр жақтағы контурдың кедергісі $3R_m$ ($R_m=\rho_ml$), ортаңғы көпірше — $R_m$. Кирхгоф ережелерінен көпіршедегі ағын $\Delta\Phi=\dfrac{N(I_1-I_2)}{5R_m}$. Фарадей заңы: $I_M=\dfrac{N_0\omega\Delta\Phi}{R}=\dfrac{2\pi fNN_0(I_1-I_2)}{5R\rho_ml}\approx1{,}18$ мА.`,
      T`3.11. Энергия негізінен ауа саңылауында: $W_m=\dfrac{\mathcal F^2}{2R_m}$, $R_m=\dfrac{d-x}{\mu_0\pi a^2}$ ⇒ тарту күші $F(x)=\dfrac{\mu_0\pi a^2\mathcal F^2}{2(d-x)^2}$. Ресми шарт $F(x_c)\ge kx_c$: $\mathcal F_0=\dfrac{d-x_c}{a}\sqrt{\dfrac{2kx_c}{\mu_0\pi}}\approx78{,}8$ А, $I_M\approx79$ мА.`,
      T`Квазистатикалық талдау (қатаңырақ): якорь тепе-теңдікте $F(x)=kx$ болып біртіндеп жылжиды, ал тепе-теңдік $\dfrac{dF}{dx}=k$ болғанда орнықтылығын жоғалтады — бұл $x=\dfrac d3\approx1{,}67$ мм $<x_c$ нүктесінде болады. Сол сәттен якорь секіріп тұйықталады: $\mathcal F_0=\dfrac1a\sqrt{\dfrac{8kd^3}{27\mu_0\pi}}\approx97{,}8$ А. Сайт екі жауапты да (78,8 және 97,8) қабылдайды.`,
    ],
    note: T`Ресми шешімнің 3.10–3.11 пункттеріндегі сандық мәндер қате. (1) (31)-формула бойынша $I_M\approx1{,}18$ мА, ресми 11,8 мА емес (10 есе қате). (2) (37)-формула бойынша $\mathcal F_0\approx78{,}8$ А, ресми 15,75 А емес; ал ресми $I_M=11{,}25$ мА ресми 15,75 А-мен де сәйкес келмейді. (3) Квазистатикалық талдауда шешуші нүкте $x=d/3$, сонда $\mathcal F_0\approx97{,}8$ А. Демек берілген сандармен $1{,}18$ мА $\ll$ 79–98 мА: ресми шешімдегі «сақтандырғыш іске қосылады» деген қорытынды тек арифметикалық қателерге сүйенеді. (31) мен (37) формулаларының өзі дұрыс — сайт оларды қабылдайды.`,
    mistake: T`Іске қосылу шартын энергиялар теңдігімен ($\frac{kx^2}{2}=\Delta W_m$) жазу — бұл якорьдің еркін қозғалғандағы ең үлкен ауытқуын береді. Іске қосылу үшін күштерді салыстыру керек.`,
  },
];

const META = {
  stage: 'Республикалық кезең', year: '2025–2026', minutes: 300,
  title: 'Физикадан Республикалық олимпиаданың қорытынды кезеңі (Астана, 2026 жылғы 21 наурыз), теориялық тур',
};

// { k, g, ...META, problems } — суреттер мен ұпайлар olympiad-theory.js-те біріктіріледі.
export const RESPA_2026 = [[9, R9], [10, R10], [11, R11]].map(([g, problems]) => ({ k: `2026-respa-${g}-t`, g, ...META, problems }));
