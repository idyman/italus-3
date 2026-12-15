const TAG_STYLES = [
  {
    match: /brand|identity|logo/i,
    className: "bg-blue-50 text-blue-900 border-blue-100",
    style: { backgroundColor: "#EAF3FF", color: "#17457A", borderColor: "#B9D8FF" },
  },
  {
    match: /ux|ui|interface|app|product/i,
    className: "bg-sky-50 text-sky-900 border-sky-100",
    style: { backgroundColor: "#E6F7FF", color: "#075985", borderColor: "#A5E4FF" },
  },
  {
    match: /web|landing|site|digital/i,
    className: "bg-cyan-50 text-cyan-900 border-cyan-100",
    style: { backgroundColor: "#E8FAFF", color: "#155E75", borderColor: "#A7F3FF" },
  },
  {
    match: /campaign|advert|art direction|creative direction/i,
    className: "bg-indigo-50 text-indigo-900 border-indigo-100",
    style: { backgroundColor: "#EEF2FF", color: "#3730A3", borderColor: "#C7D2FE" },
  },
  {
    match: /motion|video|story|film/i,
    className: "bg-blue-50 text-blue-900 border-blue-100",
    style: { backgroundColor: "#E1EEFF", color: "#1D4ED8", borderColor: "#BFDBFE" },
  },
  {
    match: /graphic|print|packaging|collateral|brochure|catalog/i,
    className: "bg-slate-50 text-slate-800 border-slate-100",
    style: { backgroundColor: "#F0F7FF", color: "#1E3A5F", borderColor: "#C6DDF6" },
  },
  {
    match: /automotive|mobility|transportation/i,
    className: "bg-sky-50 text-sky-900 border-sky-100",
    style: { backgroundColor: "#DFF4FF", color: "#0C4A6E", borderColor: "#BAE6FD" },
  },
  {
    match: /health|pharma|medical|healthcare/i,
    className: "bg-cyan-50 text-cyan-900 border-cyan-100",
    style: { backgroundColor: "#E4FBFF", color: "#164E63", borderColor: "#A5F3FC" },
  },
  {
    match: /technology|b2b|commercial/i,
    className: "bg-indigo-50 text-indigo-700 border-indigo-100",
    style: { backgroundColor: "#E8EDFF", color: "#4338CA", borderColor: "#C7D2FE" },
  },
];

export function getProjectTagClassName(tag: string) {
  const style = TAG_STYLES.find(({ match }) => match.test(tag));
  return style?.className || "bg-stone-50 text-stone-700 border-stone-100";
}

export function getProjectTagStyle(tag: string) {
  const style = TAG_STYLES.find(({ match }) => match.test(tag));
  return style?.style || { backgroundColor: "#F3F8FF", color: "#315A86", borderColor: "#D6E8FF" };
}
