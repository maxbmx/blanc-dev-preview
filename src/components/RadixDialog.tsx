import * as Dialog from '@radix-ui/react-dialog';

export default function RadixDialog() {
  return <Dialog.Root>
    <Dialog.Trigger asChild><button className="ds-btn ds-btn-primary" type="button">Porozmawiaj z nami</button></Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay style={{position:'fixed', inset:0, background:'rgba(0,0,0,.5)'}} />
      <Dialog.Content aria-describedby="dialog-description" style={{position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:'min(440px, calc(100% - 32px))', padding:'28px', background:'var(--card)', color:'var(--ink)'}}>
        <Dialog.Title style={{fontSize:'1.4rem', margin:'0 0 8px'}}>Zacznijmy rozmowę</Dialog.Title>
        <Dialog.Description id="dialog-description" style={{color:'var(--muted)', lineHeight:1.5}}>To demonstracyjna wyspa Radix UI: dialog zarządza fokusem, Escape i powrotem fokusu.</Dialog.Description>
        <div style={{display:'flex', gap:'12px', marginTop:'24px'}}><input aria-label="Adres e-mail" placeholder="ty@firma.pl" style={{flex:1, minWidth:0, padding:'12px', border:0, borderRadius:0, background:'var(--bg)', color:'var(--ink)'}} /><Dialog.Close asChild><button className="ds-btn ds-btn-primary" type="button">Wyślij</button></Dialog.Close></div>
        <Dialog.Close asChild><button type="button" aria-label="Zamknij dialog" style={{position:'absolute', right:'14px', top:'12px', minWidth:'48px', minHeight:'48px', display:'flex', alignItems:'center', justifyContent:'center', background:'transparent', border:0, color:'var(--ink)', fontSize:'1.4rem', cursor:'pointer'}}>×</button></Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
