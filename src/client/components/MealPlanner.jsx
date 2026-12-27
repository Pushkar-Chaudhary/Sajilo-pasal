import { useState } from 'react';
import { Link } from 'react-router-dom';
import { send } from '../lib/api.js';
import { money, sentence } from '../lib/format.js';
import { Icon } from './Icon.jsx';
import { AddButton } from './ProductCard.jsx';
import { Message, ProductImage } from './ui.jsx';

const MEALS = [
  { value: 'day', label: 'Whole day' },
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snack', label: 'Snack' }
];
const QUICK_PICKS = ['Vegetarian', 'Quick & easy', 'Budget-friendly'];

export function MealPlanner() {
  const [meal, setMeal] = useState('day');
  const [servings, setServings] = useState('2');
  const [preferences, setPreferences] = useState('');
  const [picks, setPicks] = useState([]);
  const [recentIdeas, setRecentIdeas] = useState([]);
  const [menu, setMenu] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const togglePick = (pick) => setPicks((current) => (current.includes(pick) ? current.filter((value) => value !== pick) : [...current, pick]));
  const stepServings = (by) => setServings((current) => String(Math.min(8, Math.max(1, (Number(current) || 1) + by))));

  const findIdeas = async (event) => {
    event?.preventDefault();
    setLoading(true);
    setError('');
    try {
      const result = await send('/api/v1/meals/recommendations', 'POST', {
        meal,
        servings: Number(servings),
        preferences: [picks.join(', '), preferences.trim()].filter(Boolean).join(', '),
        excludeIdeas: recentIdeas.slice(-9)
      });
      setMenu(result);
      setRecentIdeas((current) => [...current, ...result.ideas.map((idea) => ({
        title: idea.title,
        productIds: idea.products.map((product) => product._id)
      }))].slice(-9));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return <section className="meals" id="meal-planner" aria-labelledby="meals-title">
    <div className="wrap meals-top">
      <div>
        <h2 id="meals-title">What’s for dinner?</h2>
        <p>Say who’s eating and what you like. Gemini suggests meals using only food that’s in stock here, ready to add to your bag.</p>
      </div>
      <form onSubmit={findIdeas}>
        <fieldset>
          <legend>Meal</legend>
          <div className="segments">
            {MEALS.map((option) => <button key={option.value} type="button" aria-pressed={meal === option.value} onClick={() => setMeal(option.value)}>{option.label}</button>)}
          </div>
        </fieldset>
        <div className="meals-row">
          <div className="field">
            <label htmlFor="meal-servings">People</label>
            <div className="stepper">
              <button type="button" aria-label="Remove one person" disabled={Number(servings) <= 1} onClick={() => stepServings(-1)}><Icon name="minus" size={18} /></button>
              <input id="meal-servings" type="number" inputMode="numeric" min="1" max="8" step="1" value={servings} onChange={(event) => setServings(event.target.value)} required />
              <button type="button" aria-label="Add one person" disabled={Number(servings) >= 8} onClick={() => stepServings(1)}><Icon name="plus" size={18} /></button>
            </div>
          </div>
          <label className="field"><span>Anything to include or avoid? (optional)</span>
            <input value={preferences} onChange={(event) => setPreferences(event.target.value)} maxLength="190" placeholder="Mild spice, no peanuts" />
          </label>
        </div>
        <div className="chips" role="group" aria-label="Quick preferences">
          {QUICK_PICKS.map((pick) => <button key={pick} type="button" className="chip" aria-pressed={picks.includes(pick)} onClick={() => togglePick(pick)}>{picks.includes(pick) && <Icon name="check" size={16} />}{pick}</button>)}
        </div>
        <button className="btn btn-main btn-large" disabled={loading}>{loading ? 'Finding ideas…' : menu ? 'Update my menu' : 'Find meal ideas'}</button>
        <Message>{error}</Message>
        <small>Your preferences and the food listings are sent to Gemini. Check packaging for ingredients and allergens.</small>
      </form>
    </div>
    {menu && <div className="wrap meals-result" aria-live="polite" aria-busy={loading}>
      <div className="meals-summary"><p>{menu.summary}</p><button type="button" className="btn btn-line" onClick={() => findIdeas()} disabled={loading}><Icon name="refresh" size={18} />{loading ? 'Finding another…' : 'Try a different menu'}</button></div>
      <div className="ideas">
        {menu.ideas.map((idea, index) => <article className="idea" key={`${idea.mealType}-${idea.title}`} style={{ '--i': index }}>
          <span className="tag">{sentence(idea.mealType)}</span>
          <h3>{idea.title}</h3>
          <p>{idea.description}</p>
          <ul>{idea.products.map((product) => <li key={product._id} data-product={product._id}>
            <span className="thumb"><ProductImage src={product.images?.[0]} category={product.category} sizes="56px" /></span>
            <span className="row-copy"><Link to={`/products/${product._id}`}>{product.name}</Link><small>{money(product.price)}</small></span>
            <AddButton product={{ stock: 1, ...product }} className="btn btn-line btn-small">Add</AddButton>
          </li>)}</ul>
        </article>)}
      </div>
    </div>}
  </section>;
}
