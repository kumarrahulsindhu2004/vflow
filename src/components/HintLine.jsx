

export default function HintLine({ text }) {
  return text ? <p className="field-error" role="alert">{text}</p> : null
}
