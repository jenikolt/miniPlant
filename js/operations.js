// MINIPLANT — station operations: reactions to simulation events, harvest, rover, comms, solar farm,
// weather and time controls. Camera, selection and HUD wiring stay in main.js.

import { LIGHT_MODES, SPECIES, EARTH_REPLIES } from './config.js';
import { SITES } from './layout.js';
import { pushLog, harvestPlant, isRipe } from './state.js';

const SITE_BY_ID = new Map(SITES.map((s) => [s.id, s]));

export function createOperations({ state, world, audio, showToast, selectPlant }) {
  function drainEvents() {
    while (state.events.length) {
      const ev = state.events.shift();
      if (ev.type === 'lampsOff' && state.lightMode !== 'night') { dayMode = state.lightMode; setLight('night', 'Фотопериод 18/6: лампы переведены в дежурный режим.'); }
      else if (ev.type === 'lampsOn' && state.lightMode === 'night') setLight(dayMode, 'Фотопериод 18/6: лампы включены, спектр «' + LIGHT_MODES[dayMode].label + '».');
      else if (ev.type === 'sunset') pushLog(state, 'Закат: мелкая пыль рассеивает свет, небо у солнца голубое.', 'info');
      else if (ev.type === 'sol') pushLog(state, 'Начался сол ' + state.sol + '.', 'ok');
      else if (ev.type === 'reply') {
        const text = EARTH_REPLIES[replies % EARTH_REPLIES.length]; replies += 1;
        pushLog(state, text, 'ok'); showToast(text, 'ok', 5200); audio.notify('ok');
      } else if (ev.type === 'roverBack') {
        pushLog(state, 'Ровер «Тополь» вернулся: проба реголита на борту.', 'ok'); showToast('Ровер вернулся с пробой грунта', 'ok');
      } else if (ev.type === 'lowPower') {
        if (state.lightMode !== 'night') { dayMode = state.lightMode; setLight('night', 'Батарея ниже 12%: лампы отключены до зарядки.', 'warn'); }
        showToast('Мало энергии · лампы в дежурном режиме', 'warn', 3600);
      } else if (ev.type === 'powerOk' && state.lightMode === 'night' && !state.lampRest) {
        setLight(dayMode, 'Батарея заряжена: лампы снова включены.', 'ok');
      }
    }
  }
  let dayMode = 'veg', replies = 0;
  function setLight(mode, text, tone = 'info') { state.lightMode = mode; audio.setMode(mode); pushLog(state, text, tone); }

  function harvest(siteId) {
    const site = SITE_BY_ID.get(siteId), plant = state.plants[siteId];
    if (!site || !plant) return;
    if (!isRipe(plant)) { showToast('Ещё растёт · готовность ' + Math.floor(plant.growth * 100) + '%', 'info'); return; }
    showToast('Дрон «Шмель» летит за урожаем', 'info', 1800);
    world.drone.visit(site, 'harvest', () => {
      const kg = harvestPlant(state, siteId, site.species);
      if (!kg) return;
      const name = SPECIES[site.species].name;
      pushLog(state, 'Урожай: ' + name + ', ' + kg.toFixed(2) + ' кг. Всего собрано ' + state.basket.kg.toFixed(2) + ' кг.', 'ok');
      showToast('+' + kg.toFixed(2) + ' кг · ' + name, 'ok'); audio.notify('ok');
    });
  }
  function patrol() {
    const thirsty = [...SITES].sort((a, b) => state.plants[a.id].water - state.plants[b.id].water)[0];
    selectPlant(thirsty.id, { focus: true, announce: true });
    showToast('Самое сухое растение: влажность субстрата ' + Math.round(state.plants[thirsty.id].water * 100) + '%', 'info', 3400);
  }
  function startRover() {
    if (world.mars.rover.start()) { pushLog(state, 'Ровер «Тополь» вышел за пробой реголита.', 'info'); showToast('Ровер выехал к дюнам', 'ok'); audio.pump(); }
    else showToast('Ровер уже в рейсе', 'info');
  }
  function sendReport() {
    state.messages.push(state.sol * 86400 + state.clock + 24 * 60);
    pushLog(state, 'Отчёт отправлен на Землю. Ответ ожидается через 24 минуты.', 'info');
    showToast('Отчёт отправлен · сигнал в пути 12 минут', 'info', 3200); audio.click(880);
  }
  function cleanPanels() {
    const was = state.panelDust; state.panelDust = 0.03;
    pushLog(state, 'Панели очищены: запылённость ' + Math.round(was * 100) + '% → 3%.', 'ok');
    showToast('Пыль сдута · выработка растёт', 'ok'); audio.mist(state.mistBoost);
  }
  const DEVICE = { drone: patrol, rover: startRover, comms: sendReport, solar: cleanPanels };
  function toggleStorm() {
    state.stormOn = !state.stormOn;
    pushLog(state, state.stormOn ? 'Пришла пыльная буря: выработка панелей падает.' : 'Буря уходит, видимость восстанавливается.', state.stormOn ? 'warn' : 'ok');
    showToast(state.stormOn ? 'Пыльная буря · видимость 200 м' : 'Небо очищается', state.stormOn ? 'warn' : 'ok');
  }
  function toggleTime() { state.timeFast = !state.timeFast; showToast(state.timeFast ? 'Время ускорено · сол за 96 секунд' : 'Обычный ход времени', 'info', 2000); audio.click(620); }
  function toggleShell() { state.shell = !state.shell; showToast(state.shell ? 'Гермооболочка показана' : 'Вид в разрезе', 'info', 1800); audio.click(460); }

  return { drainEvents, harvest, patrol, toggleStorm, toggleTime, toggleShell, DEVICE };
}
