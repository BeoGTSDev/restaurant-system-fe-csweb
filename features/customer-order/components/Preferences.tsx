"use client";
import { useState } from "react";
import { extraCopy } from "../i18n";
import type { Language } from "../i18n";
import { copy, uiCopy } from "../copy";
import Icon from "./Icon";


export default function Preferences({ language, selected, required, onClose, onSave }: { language: Language; selected: string[]; required?: boolean; onClose: () => void; onSave: (items: string[]) => void | Promise<void> }) {
  const choices = ["Dairy", "Gluten", "Peanuts", "Tree nuts", "Shellfish", "Fish", "Eggs", "Soy", "Sesame", "Mustard", "Celery", "Sulphites"];
  const [items, setItems] = useState(selected);
  return <div className="overlay"><div className="preferences">
    {!required && <button className="closeButton" onClick={onClose}><Icon name="close" /></button>}<span className="preferenceIcon"><Icon name="leaf" size={32} /></span>
    <p className="eyebrow">{copy[language].dietary}</p><h2>{uiCopy[language].allergiesTitle}</h2><p>{uiCopy[language].allergiesText}</p>
    <div className="choiceGrid">{choices.map((choice) => <button key={choice} className={items.includes(choice) ? "active" : ""} onClick={() => setItems((list) => list.includes(choice) ? list.filter((x) => x !== choice) : [...list, choice])}>{items.includes(choice) && <Icon name="check" size={16} />}{extraCopy[language][choice as keyof typeof extraCopy.en]}</button>)}</div>
    <button className="primaryButton full" onClick={() => onSave(items)}>{uiCopy[language].save}</button><button className="textButton" onClick={() => onSave([])}>{uiCopy[language].none}</button>
  </div></div>;
}
