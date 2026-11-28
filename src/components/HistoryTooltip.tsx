import { format } from '../format';
import type { CursorValue } from '../history';

export interface HistoryReading {
 label: string;
 symbol: string;
 value: CursorValue;
}

const clock = new Intl.DateTimeFormat('uk-UA', {
 timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit',
 hour: '2-digit', minute: '2-digit', second: '2-digit',
});

export function HistoryTooltip({ from, to, primary, related }: {
 from: number;
 to: number | null;
 primary: readonly HistoryReading[];
 related: readonly HistoryReading[];
}) {
 const aggregate = to !== null;
 return <div className="history-tooltip" data-testid="history-tooltip" role="group" aria-label="Показники за вибраний час" tabIndex={-1}>
  <div className="history-tooltip-time">{aggregate ? clock.formatRange(from, to) : clock.format(from)} · Київ</div>
  <dl className={`history-tooltip-primary${primary.length > 1 ? ' history-tooltip-multiple' : ''}`}>
   {primary.map(({ label, symbol, value }) => <div key={label}>
    <dt>{label}{value !== 'pending' && value?.kind === 'bin' && ' · середнє'}</dt>
    <dd>
     {value === null || value === 'pending'
      ? <span className="history-tooltip-status">{value === 'pending' ? 'Готується' : 'Немає значення'}</span>
      : <><strong>{format(value.kind === 'bin' ? value.mean : value.value)} <small>{symbol}</small></strong>
        {value.kind === 'bin' && <span className="history-tooltip-extrema"><span>Мін. <b>{format(value.min)} {symbol}</b></span><span>Макс. <b>{format(value.max)} {symbol}</b></span></span>}</>}
    </dd>
   </div>)}
  </dl>
  <table aria-label="Інші показники за той самий час">
   <colgroup><col className="history-tooltip-label-column"/><col/>{aggregate && <><col/><col/></>}</colgroup>
   <thead><tr><th scope="col">Показник</th><th scope="col">{aggregate ? 'Середнє' : 'Значення'}</th>{aggregate && <><th scope="col">Мін.</th><th scope="col">Макс.</th></>}</tr></thead>
   <tbody>{related.map(({ label, symbol, value }) => <tr key={label}>
    <th scope="row">{label} ({symbol})</th>
    {value === null || value === 'pending'
     ? <td colSpan={aggregate ? 3 : 1} className="history-tooltip-status">{value === 'pending' ? 'Готується' : 'Немає значення'}</td>
     : value.kind === 'bin' ? <><td>{format(value.mean)}</td><td>{format(value.min)}</td><td>{format(value.max)}</td></> : <td>{format(value.value)}</td>}
   </tr>)}</tbody>
  </table>
 </div>;
}
