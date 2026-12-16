import LegalLayout from "@/components/legal/LegalLayout";

export default function PrivacyPolicy() {
  return (
    <LegalLayout
      title="Política de Privacidade"
      subtitle="Última atualização: 23 de julho de 2025"
    >
      <p>
        A <strong>Sazam Tecnologia</strong> valoriza a privacidade dos usuários do Sazam Workspace.
        Esta Política de Privacidade explica como coletamos, utilizamos e protegemos seus dados
        pessoais ao utilizar nossa plataforma.
      </p>

      <h2>Dados que coletamos</h2>
      <p>Quando você utiliza o Sazam Workspace, podemos coletar as seguintes informações:</p>
      <ul>
        <li>
          <strong>Dados de cadastro:</strong> nome, endereço de e-mail e senha utilizados na
          criação da sua conta.
        </li>
        <li>
          <strong>Informações da conta Google:</strong> quando você opta por entrar com o Google,
          recebemos seu nome, endereço de e-mail e foto de perfil fornecidos pelo Google.
        </li>
        <li>
          <strong>Dados criados pelo usuário:</strong> projetos, documentos, notas, tarefas,
          eventos de calendário e conversas com a assistente de IA que você cria dentro da
          plataforma.
        </li>
        <li>
          <strong>Dados de uso:</strong> informações técnicas como endereço IP, tipo de navegador
          e padrões de acesso, utilizados para garantir o funcionamento e a segurança da
          plataforma.
        </li>
      </ul>

      <h2>Como utilizamos seus dados</h2>
      <p>Utilizamos os dados coletados exclusivamente para:</p>
      <ul>
        <li>Prover o funcionamento da plataforma e seus recursos;</li>
        <li>Armazenar e organizar o conteúdo que você cria;</li>
        <li>Personalizar a experiência e melhorar continuamente o serviço;</li>
        <li>Garantir a segurança da conta e prevenir fraudes.</li>
      </ul>

      <h2>Integração com Google OAuth e serviços Google</h2>
      <p>
        O Sazam Workspace oferece integração com serviços do Google por meio do Google OAuth.
        Ao conectar sua conta Google, você autoriza explicitamente o acesso a recursos
        específicos, como o Gmail.
      </p>
      <p>
        <strong>O acesso aos seus dados do Google acontece somente com a sua autorização.</strong>{" "}
        Você pode revogar esse acesso a qualquer momento nas configurações da sua conta Google.
        Quando o acesso é revogado, o Sazam Workspace deixa imediatamente de acessar os serviços
        Google associados.
      </p>

      <h2>Compartilhamento de dados</h2>
      <p>
        A Sazam Tecnologia <strong>não vende, aluga nem compartilha seus dados pessoais</strong>{" "}
        com terceiros para fins publicitários. Seus dados são utilizados exclusivamente para o
        funcionamento da plataforma e não são compartilhados com parceiros comerciais.
      </p>

      <h2>Segurança dos dados</h2>
      <p>
        Implementamos medidas técnicas e organizacionais para proteger seus dados, incluindo
        criptografia em trânsito (TLS/SSL), armazenamento seguro em provedores de infraestrutura
        confiáveis e controle de acesso baseado em políticas rigorosas. Apenas você tem acesso
        ao conteúdo que cria dentro da plataforma.
      </p>

      <h2>Retenção e exclusão de dados</h2>
      <p>
        Seus dados são mantidos enquanto sua conta estiver ativa. Você pode solicitar a exclusão
        da sua conta e de todos os dados associados a qualquer momento entrando em contato com
        a Sazam Tecnologia. Após a solicitação, os dados serão permanentemente excluídos dos
        nossos sistemas em até 30 dias.
      </p>

      <h2>Seus direitos</h2>
      <p>Você tem o direito de:</p>
      <ul>
        <li>Acessar os dados pessoais que armazenamos sobre você;</li>
        <li>Solicitar a correção de dados incorretos ou desatualizados;</li>
        <li>Solicitar a exclusão da sua conta e dos dados associados;</li>
        <li>Revogar o acesso a serviços Google a qualquer momento.</li>
      </ul>

      <h2>Contato</h2>
      <p>
        Para exercer seus direitos, solicitar a exclusão de dados ou esclarecer dúvidas sobre
        esta política, entre em contato com a Sazam Tecnologia pelo e-mail{" "}
        <a href="mailto:contato@sazamtecnologia.site">contato@sazamtecnologia.site</a>.
      </p>
    </LegalLayout>
  );
}
