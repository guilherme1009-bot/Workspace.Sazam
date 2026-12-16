import LegalLayout from "@/components/legal/LegalLayout";

export default function TermsOfService() {
  return (
    <LegalLayout
      title="Termos de Serviço"
      subtitle="Última atualização: 23 de julho de 2025"
    >
      <p>
        Estes Termos de Serviço regem o uso do <strong>Sazam Workspace</strong>, uma plataforma
        de produtividade desenvolvida pela <strong>Sazam Tecnologia</strong>. Ao utilizar a
        plataforma, você concorda com os termos descritos abaixo.
      </p>

      <h2>Uso responsável da plataforma</h2>
      <p>
        Você concorda em utilizar o Sazam Workspace de forma responsável e em conformidade com
        todas as leis aplicáveis. É proibido utilizar a plataforma para:
      </p>
      <ul>
        <li>Atividades ilegais, fraudulentas ou que violem direitos de terceiros;</li>
        <li>Distribuir conteúdo malicioso, como vírus ou software nocivo;</li>
        <li>Tentar acessar indevidamente contas, dados ou sistemas da plataforma;</li>
        <li>Interferir no funcionamento normal do serviço ou sobrecarregar a infraestrutura.</li>
      </ul>

      <h2>Responsabilidade da conta do usuário</h2>
      <p>
        Você é responsável por manter a confidencialidade de suas credenciais de acesso e por
        toda atividade realizada em sua conta. Recomendamos a utilização de senhas fortes e
        únicas. A Sazam Tecnologia não se responsabiliza por acessos não autorizados decorrentes
        do compartilhamento de credenciais por parte do usuário.
      </p>

      <h2>Recursos do Sazam Workspace</h2>
      <p>A plataforma oferece os seguintes recursos para seus usuários:</p>
      <ul>
        <li>Gestão de projetos com organização por contexto;</li>
        <li>Editor de documentos com assistente de IA integrada;</li>
        <li>Notas, tarefas e quadros Kanban;</li>
        <li>Calendário e gerenciamento de eventos;</li>
        <li>Assistente de IA para conversas e produtividade;</li>
        <li>Integração com Gmail para leitura e envio de e-mails.</li>
      </ul>
      <p>
        Os recursos podem ser atualizados, modificados ou descontinuados a qualquer momento,
        visando a melhoria contínua da plataforma.
      </p>

      <h2>Integrações com serviços externos</h2>
      <p>
        O Sazam Workspace permite a integração com serviços externos, como o Google (Gmail e
        autenticação via Google OAuth). Ao utilizar essas integrações, você está sujeito
        também aos termos de serviço e políticas de privacidade dos respectivos provedores.
      </p>
      <p>
        O acesso a serviços externos é controlado por você e pode ser revogado a qualquer
        momento nas configurações do provedor correspondente.
      </p>

      <h2>Disponibilidade do serviço</h2>
      <p>
        A Sazam Tecnologia se esforça para manter a plataforma disponível de forma contínua,
        mas não garante que o serviço estará ininterrupto ou livre de erros. Podem ocorrer
        interrupções programadas para manutenção, atualizações ou por motivos técnicos fora do
        nosso controle. Não nos responsabilizamos por perda de dados decorrente de falhas
        técnicas, recomendando que você mantenha cópias de segurança de conteúdos importantes.
      </p>

      <h2>Propriedade intelectual</h2>
      <p>
        O Sazam Workspace, incluindo seu design, código e marca, é propriedade da Sazam
        Tecnologia. O conteúdo que você cria dentro da plataforma permanece sua propriedade.
        Ao utilizar a plataforma, você concede à Sazam Tecnologia uma licença limitada para
        processar seu conteúdo exclusivamente para prover os serviços da plataforma.
      </p>

      <h2>Atualizações dos termos</h2>
      <p>
        Estes Termos de Serviço podem ser atualizados periodicamente para refletir mudanças na
        plataforma ou em requisitos legais. A versão mais recente estará sempre disponível nesta
        página, com a data de atualização indicada. O uso continuado da plataforma após
        atualizações constitui aceitação dos novos termos.
      </p>

      <h2>Limitação de responsabilidade</h2>
      <p>
        A Sazam Tecnologia não se responsabiliza por danos indiretos, incidentais ou
        consequenciais decorrentes do uso ou da impossibilidade de uso da plataforma. A
        responsabilidade da empresa está limitada ao máximo permitido pela legislação aplicável.
      </p>

      <h2>Contato</h2>
      <p>
        Para dúvidas, sugestões ou questões relacionadas a estes Termos de Serviço, entre em
        contato com a Sazam Tecnologia pelo e-mail{" "}
        <a href="mailto:contato@sazamtecnologia.site">contato@sazamtecnologia.site</a>.
      </p>
    </LegalLayout>
  );
}
