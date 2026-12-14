import { usePage } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { SiteLink } from './Actions';

export default function StudioContact({ labels = false }) {
    const { phone, address, directions } = usePage().props;

    return <>
        {phone && <>
            {labels && <small>Phone</small>}
            <SiteLink href={'tel:' + phone.replace(/[^+0-9]/g, '').replace(/^0(?=\d{10}$)/, '+91')}>{phone}</SiteLink>
        </>}
        {labels && <small>Studio Address</small>}
        <address>
            {address}
            <SiteLink href={directions} target="_blank" rel="noopener noreferrer">
                Get directions <ArrowUpRight size={16} aria-hidden="true" />
            </SiteLink>
        </address>
    </>;
}
