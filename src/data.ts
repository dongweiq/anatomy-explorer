// SPDX-License-Identifier: CC-BY-SA-4.0
// Model-derived labels and classification. See DATA_LICENSES.md for upstream credits.
import ecorche from "./ecorche.json";
import anatomy from "./organs.json";
export type System =
  "skeleton" | "muscles" | "organs" | "vessels" | "nerves" | "skin";
export type Region = "all" | "head" | "torso" | "arms" | "legs";
export type Sex = "male" | "female";
export interface Structure {
  id: string;
  en: string;
  zh: string;
  system: System;
  layer: string;
  side: string;
  region: Region;
  dataset: "ecorche" | "anatomy";
  sex?: string;
  color?: string;
}
export interface ViewerState {
  systems: Record<System, boolean>;
  depth: number;
  opacity: number;
  hidden: string[];
  isolated: string | null;
  transparent: string[];
  region: Region;
  sex: Sex;
  labels: boolean;
  clipping: boolean;
  clipHeight: number;
}
export const DEFAULT_STATE: ViewerState = {
  systems: {
    skeleton: true,
    muscles: true,
    organs: false,
    vessels: false,
    nerves: false,
    skin: false,
  },
  depth: 2,
  opacity: 1,
  hidden: [],
  isolated: null,
  transparent: [],
  region: "all",
  sex: "male",
  labels: true,
  clipping: false,
  clipHeight: 0.9,
};
export const SYSTEMS: {
  id: System;
  label: string;
  en: string;
  color: string;
  description: string;
}[] = [
  {
    id: "muscles",
    label: "肌肉系统",
    en: "Muscular system",
    color: "#bc6863",
    description: "骨骼肌、肌腱与筋膜",
  },
  {
    id: "skeleton",
    label: "骨骼系统",
    en: "Skeletal system",
    color: "#baa98b",
    description: "骨、软骨与牙齿",
  },
  {
    id: "organs",
    label: "内脏器官",
    en: "Internal organs",
    color: "#b37c9a",
    description: "消化、呼吸与泌尿器官",
  },
  {
    id: "vessels",
    label: "循环系统",
    en: "Circulatory system",
    color: "#c65d5b",
    description: "动脉、静脉与冠状血管",
  },
  {
    id: "nerves",
    label: "神经系统",
    en: "Nervous system",
    color: "#ccad48",
    description: "脊髓与颅神经",
  },
  {
    id: "skin",
    label: "皮肤组织",
    en: "Integumentary system",
    color: "#c69c83",
    description: "人体外部形态",
  },
];
export const REGIONS: { id: Region; label: string; en: string }[] = [
  { id: "all", label: "全身", en: "Full body" },
  { id: "head", label: "头颈部", en: "Head & neck" },
  { id: "torso", label: "胸腹部", en: "Trunk" },
  { id: "arms", label: "上肢", en: "Upper limbs" },
  { id: "legs", label: "下肢", en: "Lower limbs" },
];
const dictionary: Record<string, string> = {};
const vocabulary = `pectoralis major|胸大肌;pectoralis minor|胸小肌;deltoid|三角肌;trapezius|斜方肌;biceps brachii|肱二头肌;triceps brachii|肱三头肌;rectus abdominis|腹直肌;external oblique|腹外斜肌;internal oblique|腹内斜肌;transversus abdominis|腹横肌;latissimus dorsi|背阔肌;serratus anterior|前锯肌;sternocleidomastoid|胸锁乳突肌;rectus femoris|股直肌;vastus lateralis|股外侧肌;vastus medialis|股内侧肌;vastus intermedius|股中间肌;sartorius|缝匠肌;gracilis|股薄肌;adductor longus|长收肌;adductor brevis|短收肌;adductor magnus|大收肌;adductor minimus|最小收肌;pectineus|耻骨肌;iliopsoas|髂腰肌;psoas major|腰大肌;iliacus|髂肌;gluteus maximus|臀大肌;gluteus medius|臀中肌;gluteus minimus|臀小肌;tensor fasciae latae|阔筋膜张肌;biceps femoris|股二头肌;semitendinosus|半腱肌;semimembranosus|半膜肌;gastrocnemius|腓肠肌;soleus|比目鱼肌;tibialis anterior|胫骨前肌;tibialis posterior|胫骨后肌;fibularis longus|腓骨长肌;fibularis brevis|腓骨短肌;fibularis tertius|第三腓骨肌;calcaneal tendon|跟腱;iliotibial tract|髂胫束;brachialis|肱肌;brachioradialis|肱桡肌;coracobrachialis|喙肱肌;anconeus|肘肌;pronator teres|旋前圆肌;pronator quadratus|旋前方肌;supinator|旋后肌;flexor carpi radialis|桡侧腕屈肌;flexor carpi ulnaris|尺侧腕屈肌;palmaris longus|掌长肌;flexor digitorum superficialis|指浅屈肌;flexor digitorum profundus|指深屈肌;flexor pollicis longus|拇长屈肌;flexor pollicis brevis|拇短屈肌;extensor carpi radialis longus|桡侧腕长伸肌;extensor carpi radialis brevis|桡侧腕短伸肌;extensor carpi ulnaris|尺侧腕伸肌;extensor digitorum longus|趾长伸肌;extensor digitorum|指伸肌;extensor pollicis longus|拇长伸肌;extensor pollicis brevis|拇短伸肌;extensor indicis|示指伸肌;extensor digiti minimi|小指伸肌;abductor pollicis longus|拇长展肌;abductor pollicis brevis|拇短展肌;opponens pollicis|拇对掌肌;adductor pollicis|拇收肌;flexor retinaculum of wrist|腕屈肌支持带;flexor digiti minimi brevis of hand|小指短屈肌;abductor digiti minimi of hand|小指展肌;opponens digiti minimi of hand|小指对掌肌;set of dorsal interossei of hand|骨间背侧肌群;set of palmar interossei of hand|骨间掌侧肌群;set of lumbricals of hand|蚓状肌群;supraspinatus|冈上肌;infraspinatus muscle|冈下肌;subscapularis|肩胛下肌;teres major|大圆肌;teres minor|小圆肌;rhomboid major|大菱形肌;rhomboid minor|小菱形肌;levator scapulae|肩胛提肌;subclavius|锁骨下肌;quadratus lumborum|腰方肌;serratus posterior superior|上后锯肌;serratus posterior inferior|下后锯肌;external intercostal muscle|肋间外肌;spinalis thoracis|胸棘肌;longissimus thoracis|胸最长肌;longissimus cervicis|颈最长肌;longissimus capitis|头最长肌;iliocostalis thoracis|胸髂肋肌;iliocostalis cervicis|颈髂肋肌;iliocostalis lumborum|腰髂肋肌;multifidus cervicis|颈多裂肌;multifidus thoracis|胸多裂肌;multifidus lumborum|腰多裂肌;rotatores|回旋肌;semispinalis capitis|头半棘肌;semispinalis cervicis|颈半棘肌;semispinalis thoracis|胸半棘肌;splenius capitis|头夹肌;splenius cervicis|颈夹肌;scalenus anterior|前斜角肌;scalenus medius|中斜角肌;scalenus posterior|后斜角肌;obliquus capitis inferior|头下斜肌;obliquus capitis superior|头上斜肌;rectus capitis posterior major|头后大直肌;rectus capitis posterior minor|头后小直肌;sternohyoid|胸骨舌骨肌;sternothyroid|胸骨甲状肌;thyrohyoid|甲状舌骨肌;omohyoid|肩胛舌骨肌;temporalis|颞肌;masseter|咬肌;medial pterygoid|翼内肌;lateral pterygoid|翼外肌;frontalis|额肌;orbicularis oris|口轮匝肌;orbicularis oculi|眼轮匝肌;zygomaticus major|颧大肌;zygomaticus minor|颧小肌;mentalis|颏肌;nasalis|鼻肌;procerus|降眉间肌;corrugator supercilii|皱眉肌;risorius|笑肌;levator labii superioris|提上唇肌;depressor labii inferioris|降下唇肌;depressor anguli oris|降口角肌;piriformis|梨状肌;obturator internus|闭孔内肌;obturator externus|闭孔外肌;gemellus superior|上孖肌;gemellus inferior|下孖肌;quadratus femoris|股方肌;popliteus|腘肌;plantaris|跖肌;flexor digitorum longus|趾长屈肌;flexor digitorum brevis|趾短屈肌;flexor hallucis longus|拇长屈肌;flexor hallucis brevis|拇短屈肌;extensor hallucis longus|拇长伸肌;extensor hallucis brevis|拇短伸肌;adductor hallucis|拇收肌;abductor hallucis|拇展肌;abductor digiti minimi of foot|小趾展肌;flexor digiti minimi brevis of foot|小趾短屈肌;opponens digiti minimi of foot|小趾对跖肌;first lumbrical of foot|第一蚓状肌（足）;second lumbrical of foot|第二蚓状肌（足）;third lumbrical of foot|第三蚓状肌（足）;fourth lumbrical of foot|第四蚓状肌（足）;first plantar interosseous of foot|第一骨间足底肌;second plantar interosseous of foot|第二骨间足底肌;third plantar interosseous of foot|第三骨间足底肌;posterior layer of thoracolumbar fascia|胸腰筋膜后层;linea alba|腹白线;femur|股骨;humerus|肱骨;tibia|胫骨;fibula|腓骨;radius|桡骨;ulna|尺骨;patella|髌骨;clavicle|锁骨;scapula|肩胛骨;talus|距骨;calcaneus|跟骨;navicular bone|足舟骨;cuboid bone|骰骨;hip bone|髋骨;mandible|下颌骨;maxilla|上颌骨;frontal bone|额骨;parietal bone|顶骨;occipital bone|枕骨;temporal bone|颞骨;sphenoid bone|蝶骨;ethmoid bone|筛骨;zygomatic bone|颧骨;nasal bone|鼻骨;hyoid bone|舌骨;atlas|寰椎;axis|枢椎;sacrum|骶骨;coccyx|尾骨;body of sternum|胸骨体;manubrium of sternum|胸骨柄;xiphoid process|剑突;sternum|胸骨;skull|颅骨;teeth|牙齿;skin|皮肤`;
vocabulary.split(";").forEach((pair) => {
  const [en, zh] = pair.split("|");
  dictionary[en] = zh;
});
const affixes: Record<string, string> = {
  "sternocostal part of ": "胸肋部",
  "clavicular part of ": "锁骨部",
  "abdominal part of ": "腹部",
  "acromial part of ": "肩峰部",
  "spinal part of ": "肩胛冈部",
  "descending part of ": "降部",
  "ascending part of ": "升部",
  "transverse part of ": "横部",
  "lateral head of ": "外侧头",
  "medial head of ": "内侧头",
  "long head of ": "长头",
  "short head of ": "短头",
  "humeral head of ": "肱骨头",
  "ulnar head of ": "尺骨头",
  "superficial part of ": "浅部",
  "deep part of ": "深部",
  "superior head of ": "上头",
  "inferior head of ": "下头",
  "oblique head of ": "斜头",
  "transverse head of ": "横头",
  "orbital part of ": "眶部",
  "palpebral part of ": "睑部",
};
export function translateName(name: string): string {
  let base = name
    .toLowerCase()
    .replace(/left |right /g, "")
    .replace(/ \(2\)$/, "");
  if (dictionary[base]) return dictionary[base];
  for (const [prefix, suffix] of Object.entries(affixes))
    if (base.startsWith(prefix)) {
      const word = dictionary[base.slice(prefix.length)];
      if (word) return `${word}（${suffix}）`;
    }
  const rib = base.match(/(?:rib|costal cartilage) (\d+)/);
  if (rib)
    return `第 ${rib[1]} ${base.includes("cartilage") ? "肋软骨" : "肋骨"}`;
  const vertebra = base.match(/(cervical|thoracic|lumbar) vertebra (\d+)/);
  if (vertebra)
    return `第 ${vertebra[2]} ${({ cervical: "颈", thoracic: "胸", lumbar: "腰" } as Record<string, string>)[vertebra[1]]}椎`;
  return name.replace(/^Left |^Right /, "");
}
const organNames: Record<string, string> = {
  heart: "心脏",
  lung: "肺",
  liver: "肝脏",
  stomach: "胃",
  kidney: "肾脏",
  brain: "大脑",
  brainstem: "脑干",
  cerebellum: "小脑",
  small_intestine: "小肠",
  colon: "结肠",
  pancreas: "胰腺",
  spleen: "脾脏",
  bladder: "膀胱",
  trachea: "气管",
  bronchi: "支气管",
  esophagus: "食管",
  gallbladder: "胆囊与胆管",
  appendix: "阑尾",
  larynx: "喉",
  pharynx: "咽",
  tongue: "舌",
  eye: "眼球",
  adrenal: "肾上腺",
  ureter: "输尿管",
  uterus: "子宫",
  ovary: "卵巢",
  fallopian_tubes: "输卵管",
  vagina: "阴道",
  reproductive: "男性生殖器官",
  prostate: "前列腺",
  breast: "乳腺",
  thymus: "胸腺",
  pituitary: "垂体",
  salivary_glands: "唾液腺",
  spinal_cord: "脊髓",
  cranial_nerves: "颅神经",
  aorta: "主动脉",
  carotid: "颈动脉",
  coronary_arteries: "冠状动脉",
  vena_cava_inferior: "下腔静脉",
  vena_cava_superior: "上腔静脉",
  pulmonary_vessels: "肺血管",
  arteries_abdomen: "腹部动脉",
  arteries_thorax: "胸部动脉",
  arteries_head: "头颈部动脉",
  arteries_arm: "上肢动脉",
  arteries_leg: "下肢动脉",
  arteries_pelvis: "盆部动脉",
  veins_abdomen: "腹部静脉",
  veins_thorax: "胸部静脉",
  veins_arm: "上肢静脉",
  veins_leg: "下肢静脉",
  veins_pelvis: "盆部静脉",
  spine_cervical: "颈椎",
  spine_lumbar: "腰椎",
  spine_thoracic: "胸椎",
  clavicle: "锁骨",
  foot: "足骨",
  forearm: "前臂骨",
  hand: "手骨",
  mandible: "下颌骨",
  patella: "髌骨",
  pelvis: "骨盆与骶骨",
  ribs: "肋骨",
  lower_leg: "小腿骨",
  scapula: "肩胛骨",
  skull: "颅骨",
  sternum: "胸骨",
  teeth: "牙齿与牙龈",
  femur: "股骨",
  humerus: "肱骨",
  skin: "皮肤",
  abdominal_muscles: "腹壁肌群",
  back_muscles: "背肌群",
  calf: "小腿肌群",
  chest_muscles: "胸大肌",
  deltoid: "三角肌",
  diaphragm: "膈肌",
  foot_muscles: "足肌群",
  forearm_muscles: "前臂肌群",
  gluteal: "臀肌群",
  hamstrings: "腘绳肌群",
  hand_muscles: "手肌群",
  iliopsoas: "髂腰肌",
  adductors: "内收肌群",
  intercostals: "肋间肌",
  neck_muscles: "颈肌群",
  pelvic_floor: "盆底肌",
  quadriceps: "股四头肌",
  rotator_cuff: "肩袖肌群",
  shin_muscles: "小腿前肌群",
  shoulder_muscles: "肩带肌群",
  trapezius: "斜方肌",
  upper_arm_muscles: "上臂肌群",
};
function inferRegion(name: string): Region {
  const n = name.toLowerCase();
  if (
    /femor|tibia|fibul|halluc|foot|toe|glute|patella|sartorius|gracilis|calcan|soleus|gastrocnem|poplite|plantar|leg|quadricep|hamstring|adductor (long|brev|magn)|iliotib/.test(
      n,
    )
  )
    return "legs";
  if (
    /humer|brachi|carpi|pollic|hand|finger|ulna|radius|radial|deltoid|scapul|teres|arm|supin|pronat|palmar|tricep|wrist|clavic/.test(
      n,
    )
  )
    return "arms";
  if (
    /capit|cervic|head|skull|brain|cranial|nasal|orbic|zygom|oris|mandib|maxill|occipit|tempor|front|eye|neck|thyro|hyoid|tongue|mentalis|pteryg|masseter|pharyn|larynx|sphenoid|ethmoid|pariet|scalen/.test(
      n,
    )
  )
    return "head";
  return "torso";
}
export const STRUCTURES: Structure[] = [
  ...ecorche.map((s) => ({
    id: `e:${s.name}`,
    en: s.name,
    zh: translateName(s.name),
    system: (s.layer === "skeleton" ? "skeleton" : "muscles") as System,
    layer: s.layer,
    side: s.side,
    region: inferRegion(s.name),
    dataset: "ecorche" as const,
  })),
  ...anatomy.map((s) => ({
    id: `a:${s.key}`,
    en: s.label,
    zh: organNames[s.key.replace(/_[lr]$/, "")] || s.label,
    system: s.system as System,
    layer: s.system,
    side: s.key.endsWith("_l")
      ? "left"
      : s.key.endsWith("_r")
        ? "right"
        : "midline",
    region: inferRegion(s.key + " " + s.label),
    dataset: "anatomy" as const,
    sex: "sex" in s ? s.sex : undefined,
    color: s.color,
  })),
];
export const BY_ID = Object.fromEntries(STRUCTURES.map((s) => [s.id, s]));
export const DEFAULT_SELECTION = "e:Sternocostal part of left pectoralis major";
export const SIDE_NAMES: Record<string, string> = {
  left: "左侧",
  right: "右侧",
  midline: "正中",
};
export function useAnatomy(state: ViewerState) {
  return (
    state.sex === "female" ||
    state.systems.organs ||
    state.systems.vessels ||
    state.systems.nerves ||
    state.systems.skin
  );
}
export function catalogFor(state: ViewerState) {
  return STRUCTURES.filter(
    (s) =>
      s.dataset === (useAnatomy(state) ? "anatomy" : "ecorche") &&
      (!s.sex || s.sex === state.sex),
  );
}
export interface Article {
  intro: string;
  facts: string[];
}
export function articleFor(s: Structure): Article {
  const system = SYSTEMS.find((x) => x.id === s.system)!;
  return {
    intro: "当前选中" + s.zh + "。模型目录将其归入" + system.label + "，可旋转视角并结合相邻结构观察。",
    facts: [
      "目录分区为" + REGIONS.find((r) => r.id === s.region)?.label + "，侧别为" + (SIDE_NAMES[s.side] || "正中") + "。分类用于浏览辅助。",
      s.layer === "deep muscles"
        ? "可隐藏表层肌肉，或单独显示当前结构，再从多个方向观察。"
        : "使用「单独显示」或「透明」工具，调整当前结构与周围模型的显示方式。",
    ],
  };
}
