import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { ServiceIcon } from '@/components/ServiceIcon';
import { PortraitTrain } from '@/components/site/PortraitTrain';
import { Gallery } from '@/components/site/Gallery';
import { Header } from '@/components/site/Header';
import { Hours, NextFree } from '@/components/site/Live';
import { beforeAfter, business, gallery, portraits, services, whatsappLink } from '@/lib/content';
import styles from './page.module.css';

const FAQ: [string, string][] = [
  ['¿Cómo reservo?', 'Elige el servicio, el día y la hora, y déjanos tus datos y los de tu perro. La hora queda tomada y te la confirmamos por WhatsApp.'],
  ['¿Tengo que pagar al reservar?', 'No. En esta página no se cobra nada.'],
  ['¿Puedo cambiar o cancelar mi hora?', 'Sí. Escríbenos por WhatsApp con el nombre de tu perro y la hora que tenías.'],
  ['¿Atienden perros de todos los tamaños?', 'Atendemos pequeños, medianos y grandes. Si el tuyo es muy grande, cuéntalo en las observaciones al reservar.'],
  ['Mi perro se pone nervioso, ¿qué hago?', 'Escríbelo al reservar: si le asusta el secador o no le gusta que le toquen las patas, conviene saberlo antes.'],
];

const STEPS: [string, string][] = [
  ['Reservas tu hora', 'Eliges el servicio, el día y la hora desde el celular.'],
  ['Te confirmamos', 'Claudia revisa la reserva y te escribe por WhatsApp.'],
  ['Traes a tu perro', 'A la hora elegida, en Villa Bicentenario.'],
  ['Lo retiras peinado', 'Te avisamos cuando esté listo.'],
];

const PREP = [
  'Sácalo a pasear antes, así llega más tranquilo.',
  'Que tenga sus vacunas al día.',
  'Cuéntanos si tiene nudos, alergias o miedos.',
];

const externo = { target: '_blank', rel: 'noreferrer' };

export default function Home() {
  return (
    <>
      <a className="btn btn-sm skip" href="#contenido">Saltar al contenido</a>
      <Header />
      <main id="contenido">
        <section className={styles.hero}>
          <div className={`wrap ${styles.heroGrid}`}>
            <div className={styles.heroText}>
              <h1>Peluquería canina con amor, en Molina</h1>
              <p>Elige el servicio, el día y la hora desde tu celular. Claudia te confirma por WhatsApp.</p>
              <div className={styles.heroActions}>
                <Link href="/reservar" className="btn btn-lg">Reservar hora</Link>
                <NextFree />
              </div>
            </div>
            <figure className={styles.heroPhoto}>
              <Image src="/fotos/real-25.jpg" alt="Teddy, un perro blanco, sonríe con su pañuelo navideño sobre la mesa de peluquería" fill loading="eager" fetchPriority="high" sizes="(min-width: 56rem) 36rem, 100vw" />
              <figcaption className="tag">Teddy</figcaption>
            </figure>
          </div>
        </section>
        <div className={styles.train}><div className="comb-edge" /></div>

        <section id="servicios" className={`wrap ${styles.section} ${styles.split}`}>
          <div className={styles.head}>
            <h2>¿Qué necesita tu regalón?</h2>
            <p className="hint">Servicios de ejemplo para esta maqueta. El valor, según tamaño y pelaje, se confirma por WhatsApp.</p>
          </div>
          <ul className={styles.services}>
            {services.map((s) => (
              <li key={s.id}>
                <Link href={`/reservar?servicio=${s.id}`}>
                  <ServiceIcon service={s.id} size={36} />
                  <div className={styles.serviceCopy}>
                    <h3>{s.name}</h3>
                    <p>{s.detail}</p>
                  </div>
                  <span className={styles.go}>Reservar <Icon name="right" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section id="visita" className={styles.journey}>
          <div className={`wrap ${styles.journeyGrid}`}>
            <div className={`${styles.head} ${styles.journeyHead}`}>
              <h2>Tu visita, paso a paso</h2>
              <p className="hint">Texto de ejemplo, por confirmar con el negocio.</p>
            </div>
            <figure className={`${styles.aboutPhoto} ${styles.journeyPhoto}`}>
              <Image src="/fotos/real-26.jpg" alt="Luz, con moños rojos y pañuelo navideño, sobre la mesa de peluquería" fill sizes="(min-width: 56rem) 28rem, 100vw" />
              <figcaption className="tag">Luz</figcaption>
            </figure>
            <div className={styles.journeyBody}>
              <ol className={styles.steps}>
                {STEPS.map(([title, detail]) => (
                  <li key={title}>
                    <strong>{title}</strong>
                    <span>{detail}</span>
                  </li>
                ))}
              </ol>
              <div className={styles.head}>
                <h3>Antes de venir</h3>
                <ul className={styles.prep}>
                  {PREP.map((tip) => (
                    <li key={tip}>
                      <Icon name="check" /> {tip}
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/reservar" className="btn btn-lg">Reservar hora</Link>
            </div>
          </div>
        </section>

        <section id="peluqueria" className={`wrap ${styles.section} ${styles.about}`}>
          <figure className={styles.aboutPhoto}>
            <Image src="/fotos/real-06.jpg" alt="Facundo recién peinado, con pañuelo, sentado en la mesa de la peluquería" fill sizes="(min-width: 56rem) 28rem, 100vw" />
            <figcaption className="tag">Facundo</figcaption>
          </figure>
          <div className={styles.head}>
            <h2>Salen peinados, con pañuelo y con foto</h2>
            <p>
              Pelukán es la peluquería canina y pet shop de {business.owner}, en Villa Bicentenario. Aquí los perros se
              atienden con cariño y cada visita queda retratada.
            </p>
            <p>
              En <a href={business.instagram} {...externo}>Instagram</a> ya van más de 9.500 publicaciones: busca ahí a los
              vecinos de cuatro patas de Molina.
            </p>
          </div>
        </section>

        <section id="fotos" className={styles.photos}>
          <div className={`wrap ${styles.stack}`}>
            <h2>Recién salidos de la peluquería</h2>
            <Gallery photos={gallery} />
          </div>
        </section>

        <section className={styles.seasons}>
          <div className={`wrap ${styles.seasonsInner}`}>
            <div className={styles.seasonsHead}>
            <h2>Cada temporada, un retrato con su nombre</h2>
            <a className={`btn ${styles.light}`} href={business.instagram} {...externo}>
              <Icon name="instagram" /> Ver en Instagram
            </a>
            </div>
            <PortraitTrain photos={portraits} />
          </div>
        </section>

        {beforeAfter.length > 0 && (
          <section className={`wrap ${styles.section} ${styles.stack}`}>
            <h2>Antes y después</h2>
            {beforeAfter.map((pair) => (
              <div key={pair.name} className={styles.pair}>
                {([['Antes', pair.before], ['Después', pair.after]] as const).map(([label, src]) => (
                  <figure key={label} className={styles.aboutPhoto}>
                    <Image src={src} alt={`${pair.name}, ${label.toLowerCase()}`} fill sizes="50vw" />
                    <figcaption className="tag">{label}</figcaption>
                  </figure>
                ))}
              </div>
            ))}
          </section>
        )}

        <section id="preguntas" className={`wrap ${styles.section} ${styles.split}`}>
          <div className={styles.head}>
            <h2>Preguntas frecuentes</h2>
            <p className="hint">Respuestas de ejemplo, por confirmar con el negocio.</p>
          </div>
          <div className={styles.faq}>
            {FAQ.map(([question, answer]) => (
              <details key={question} name="faq">
                <summary>
                  {question}
                  <Icon name="plus" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="visitanos" className={styles.visit}>
          <div className={`wrap ${styles.visitGrid}`}>
            <div className={styles.head}>
              <h2>Horario de atención</h2>
              <Hours />
              <p className="hint">Horario de ejemplo. Las horas libres reales se ven al reservar.</p>
            </div>
            <div className={styles.head}>
              <h2>Dónde estamos</h2>
              <address>
                {business.address}
                <br />
                {business.city}
              </address>
              <div className={styles.contact}>
                <a className="btn" href={business.maps} {...externo}><Icon name="pin" /> Cómo llegar</a>
                <a className="btn btn-line" href={whatsappLink('Hola, quiero hacer una consulta sobre la peluquería.')} {...externo}>
                  <Icon name="whatsapp" /> {business.phone}
                </a>
                <a className="btn btn-line" href={business.instagram} {...externo}><Icon name="instagram" /> @pelukan_molina</a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <div className="comb-edge" style={{ background: 'var(--cafe)', rotate: '180deg' }} />
      <footer className={styles.footer}>
        <div className={`wrap ${styles.footerGrid}`}>
          <div className={styles.head}>
            <Logo />
            <p>Peluquería canina y pet shop<br />{business.address}, Molina</p>
          </div>
          <Link href="/reservar" className={`btn ${styles.light}`}>Reservar hora</Link>
          <p className={styles.legal}>
            Maqueta de demostración: horarios, servicios y reservas son de ejemplo. <Link href="/admin">Administración</Link>
          </p>
        </div>
      </footer>
    </>
  );
}
