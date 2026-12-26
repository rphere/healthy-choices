import { DIETS, MAX_AVOID, type Diet } from "../../shared/types";

const LABELS: Record<Diet, string> = {
  none: "Anything goes",
  vegetarian: "Vegetarian",
  vegan: "Vegan",
  pescatarian: "Pescatarian",
  "meat-eater": "Meat-eater",
};

type Props = { diet: Diet; avoid: string; onDiet: (d: Diet) => void; onAvoid: (s: string) => void };

export default function DietPicker({ diet, avoid, onDiet, onAvoid }: Props) {
  return (
    <section className="card prefs">
      <fieldset>
        <legend>How do you eat?</legend>
        <div className="chips">
          {DIETS.map((d) => (
            <label key={d} className="chip">
              <input type="radio" name="diet" className="sr-only" checked={diet === d} onChange={() => onDiet(d)} />
              {LABELS[d]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="avoid">
        <span>Foods I avoid</span>
        <input value={avoid} maxLength={MAX_AVOID} onChange={(e) => onAvoid(e.target.value)} placeholder="peanuts, mushrooms" />
      </label>
    </section>
  );
}
