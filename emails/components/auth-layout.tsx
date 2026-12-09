import * as React from "react";
import { Html, Head, Preview, Body, Container, Section, Row, Column, Heading, Text, Button, Hr } from "react-email";

export type AuthEmailProps = { actionUrl?: string };

export function AuthEmailLayout({ kind, actionUrl }: AuthEmailProps & { kind: "invite" | "recovery" }) {
  const invite = kind === "invite";
  const flow = invite ? "invite" : "recovery";
  const tokenQuery = `token_hash={{ .TokenHash }}&type=${flow}`;
  const actionLabel = invite ? "Terima undangan & buat kata sandi" : "Buat kata sandi baru";
  return <Html lang="id">
    <Head><meta name="color-scheme" content="light dark" /><meta name="supported-color-schemes" content="light dark" /><style>{`
      @media(max-width:560px){.email-outer>tbody>tr>td{padding:20px 12px!important}.email-content>tbody>tr>td{padding:28px 24px!important}.email-heading{font-size:25px!important}.email-brand>tbody>tr>td{padding:22px 24px!important}}
      @media(prefers-color-scheme:dark){.email-body,.email-body>table{background:#121619!important}.email-card{background:#1C2227!important;border-color:#35414B!important}.email-copy,.email-heading{color:#E7EBEE!important}.email-secondary,.email-footer{color:#A7B2BB!important}.email-info{background:#252D34!important;border-color:#35414B!important}.email-line{border-color:#35414B!important}}
    `}</style></Head>
    <Preview>{invite ? "Undangan akses AJM Monitoring. Buat kata sandi untuk mulai menggunakan akun Anda." : "Buat kata sandi baru untuk akun AJM melalui tautan pribadi Anda."}</Preview>
    <Body lang="id" className="email-body" style={s.body}>
      <Section className="email-outer" style={{ padding: "40px 16px" }}>
        <Container className="email-card" style={s.container}>
          <Section className="email-brand" style={s.brand}><Row><Column style={{ width: 52 }}><Text style={s.mark}>AJM</Text></Column><Column><Text style={s.brandName}>AJM Monitoring</Text><Text style={s.brandDescription}>PO &amp; Project Workspace</Text></Column></Row></Section>
          <Section className="email-content" style={s.content}>
            <Heading className="email-heading" style={s.heading}>{invite ? "Anda diundang ke AJM." : "Buat kata sandi baru."}</Heading>
            <Text className="email-copy" style={s.copy}>{invite ? "Admin mengundang Anda untuk bergabung ke workspace AJM Monitoring. Akses proyek dan PO sesuai peran yang diberikan kepada akun Anda." : "Kami menerima permintaan untuk mengatur ulang kata sandi akun AJM Anda. Buka tautan pribadi di bawah untuk membuat kata sandi baru."}</Text>
            <Section className="email-info" style={s.info}><Text className="email-copy" style={s.infoTitle}>{invite ? "Mulai dalam dua langkah" : "Kata sandi tetap milik Anda"}</Text><Text className="email-secondary" style={s.infoCopy}>{invite ? "Terima undangan, lalu buat kata sandi sendiri. Setelah selesai, Anda dapat masuk ke dashboard AJM." : "Kata sandi lama tetap berlaku sampai Anda menyimpan kata sandi baru. Kami tidak meminta kata sandi melalui email."}</Text></Section>
            {actionUrl ? <Button href={actionUrl} style={s.button}>{actionLabel}</Button> : <>
              {"{{ if and .RedirectTo (ne .RedirectTo .SiteURL) }}"}
              <Button href={`{{ .RedirectTo }}&${tokenQuery}`} style={s.button}>{actionLabel}</Button>
              {"{{ else }}"}
              <Button href={`{{ .SiteURL }}/auth/callback?flow=${flow}&${tokenQuery}`} style={s.button}>{actionLabel}</Button>
              {"{{ end }}"}
            </>}
            <Text className="email-secondary" style={s.note}>{invite ? "Tautan undangan bersifat pribadi dan memiliki batas waktu. Jika sudah kedaluwarsa, minta Admin mengirim ulang undangan." : "Jika Anda tidak meminta perubahan ini, abaikan email ini. Akun Anda tidak berubah hanya dengan menerima email."}</Text>
            <Hr className="email-line" style={s.line} />
            <Text className="email-secondary" style={s.security}>Jangan teruskan tautan ini kepada orang lain. Admin AJM tidak memerlukan kata sandi Anda untuk mengatur akses workspace.</Text>
          </Section>
        </Container>
        <Text className="email-footer" style={s.footer}>AJM Monitoring · Akses workspace proyek</Text>
      </Section>
    </Body>
  </Html>;
}

const s = {
  body: { margin: 0, backgroundColor: "#F3F4F4", fontFamily: 'Arial, "Helvetica Neue", sans-serif', color: "#1F2428" },
  container: { maxWidth: "544px", backgroundColor: "#FFFFFF", border: "1px solid #D9DEE2", borderRadius: "16px", overflow: "hidden" },
  brand: { padding: "25px 34px", backgroundColor: "#181E23" },
  mark: { width: "40px", height: "40px", margin: 0, backgroundColor: "#F5B544", borderRadius: "10px", color: "#20252B", textAlign: "center" as const, lineHeight: "40px", fontSize: "12px", fontWeight: 700 },
  brandName: { margin: 0, color: "#F3F4F4", fontSize: "14px", fontWeight: 600, lineHeight: "21px" },
  brandDescription: { margin: 0, color: "#A7B2BB", fontSize: "11px", lineHeight: "18px" },
  content: { padding: "34px" },
  heading: { margin: "0 0 18px", color: "#1F2428", fontSize: "28px", fontWeight: 600, lineHeight: "36px", letterSpacing: "-0.6px" },
  copy: { margin: "0 0 24px", color: "#39464F", fontSize: "14px", lineHeight: "24px" },
  info: { marginBottom: "25px", padding: "17px 18px", backgroundColor: "#F3F4F4", border: "1px solid #E5E8EA", borderRadius: "10px" },
  infoTitle: { margin: "0 0 5px", color: "#1F2428", fontWeight: 600, fontSize: "12px", lineHeight: "20px" },
  infoCopy: { margin: 0, color: "#596771", fontSize: "12px", lineHeight: "21px" },
  button: { padding: "15px 21px", borderRadius: "8px", backgroundColor: "#F5B544", color: "#20252B", fontSize: "13px", fontWeight: 600, textAlign: "center" as const, textDecoration: "none", lineHeight: "20px" },
  note: { margin: "23px 0", color: "#596771", fontSize: "12px", lineHeight: "21px" },
  line: { margin: "0 0 18px", borderColor: "#E5E8EA" },
  security: { margin: 0, color: "#596771", fontSize: "11px", lineHeight: "19px" },
  footer: { margin: "22px 0 0", color: "#596771", textAlign: "center" as const, fontSize: "11px", lineHeight: "18px" },
} satisfies Record<string, React.CSSProperties>;
