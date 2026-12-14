import { useRef, useState } from 'react';
import { Asterisk, Pause, Play } from 'lucide-react';
import { IconButton } from './Actions';
import { usePlayback } from './motion';

export default function PortfolioMarquee({ collections }) {
    const root = useRef(null);
    const { visible, reduced } = usePlayback(root);
    const [paused, pause] = useState(false);
    if (!collections.length) return null;
    const names = collections.map(item=>item.title);
    const line = Array(reduced ? 1 : Math.max(1,Math.ceil(100/names.join('').length))).fill(names).flat();
    return <div ref={root} className={'ticker'+(!visible || paused ? ' resting':'')}>
        <div className="ticker-track" style={{'--duration':Math.max(1,line.join('').length/100)*60+'s'}}>
            {[0,1].map(copy=><div aria-hidden={copy===1} key={copy}>
                {line.map((name,i)=><span aria-hidden={i>=names.length} key={i}>{name}<Asterisk aria-hidden="true" /></span>)}
            </div>)}
        </div>
        {!reduced && <IconButton label={paused?'Play marquee':'Pause marquee'} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}</IconButton>}
    </div>;
}
