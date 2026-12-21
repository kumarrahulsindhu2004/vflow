import { FaBaby, FaBone, FaBrain, FaCut, FaEye, FaHandHoldingMedical, FaHeartbeat, FaLungs, FaSpa, FaStethoscope, FaTooth, FaUserMd } from "react-icons/fa"
import { FiGrid, FiTag, FiUsers } from "react-icons/fi"

const RULES = [
  [/cardio|heart/, FaHeartbeat, "heart"],
  [/derma|skin|allerg/, FaHandHoldingMedical, "skin"],
  [/pedia|child|baby|infant/, FaBaby, "child"],
  [/ortho|bone|joint|spine/, FaBone, "bone"],
  [/dent|tooth|teeth|oral/, FaTooth, "tooth"],
  [/eye|ophthal|vision/, FaEye, "eye"],
  [/neuro|brain/, FaBrain, "brain"],
  [/lung|pulmo|respir|chest/, FaLungs, "lung"],
  [/physic|general|family|gp\b|consult/, FaStethoscope, "care"],
  [/hair|cut|barber|beard/, FaCut, "hair"],
  [/spa|facial|massage|beauty|nail/, FaSpa, "spa"],
]

export function serviceLook(row) {
  const name = String(row?.name || "").toLowerCase()
  const hit = RULES.find(([pattern]) => pattern.test(name))
  if (hit) return { Icon: hit[1], tone: hit[2] }
  if (row?.type === "class") return { Icon: FiUsers, tone: "class" }
  if (row?.type === "service") return { Icon: FiTag, tone: "service" }
  if (row?.type === "speciality") return { Icon: FaUserMd, tone: "care" }
  return { Icon: FiGrid, tone: "service" }
}
