# Simulador Geopolítico

Aplicação web demonstrativa de simulação política, econômica e institucional na América do Sul. A interface é feita com React, TypeScript, Vite e Tailwind CSS.

> **Estado atual:** a persistência usada pela aplicação principal é local, no `localStorage` do navegador. A presença de configuração e regras do Firebase no repositório não significa que o fluxo atual de jogo esteja sincronizado entre usuários. A implementação ativa pode ser conferida em `src/services/simulationRepository.ts`.

## Requisitos

- [Bun](https://bun.sh/) compatível com o arquivo `bun.lock`.
- Git.

## Executar localmente

```bash
bun install --frozen-lockfile
bun run dev
```

O Vite inicia o servidor na porta 3000. Use `bun run build` para gerar a versão de produção em `dist/` e `bun run preview` para servi-la localmente.

## Verificações

```bash
bun run typecheck
bun run test:rules
bun run build
```

- `typecheck` verifica os tipos TypeScript sem emitir arquivos.
- `test:rules` executa os testes de contrato existentes para as regras do Firestore.
- Os testes atuais das regras incluem verificações estáticas e um avaliador de invariantes; **não substituem** testes de integração com o Firebase Emulator Suite.

## Estrutura principal

- `src/App.tsx`: estado e coordenação das telas e ações da simulação.
- `src/components/`: componentes e telas da interface.
- `src/data/`: dados iniciais do cenário.
- `src/services/simulationRepository.ts`: persistência local e dados iniciais.
- `src/services/firebaseClient.ts`: inicialização do cliente Firebase.
- `src/utils/`: mecanismos de simulação e regras de negócio.
- `firestore.rules`: regras de acesso ao Firestore.
- `firestore.rules.test.ts`: verificações de contrato das regras.

## Firebase e segurança

O arquivo `firebase-applet-config.json` contém configuração de cliente. A chave de API de um app Firebase para navegador não deve ser tratada como segredo; restrinja-a conforme a configuração do projeto e proteja os dados com regras de segurança. Nunca coloque credenciais de servidor ou chaves privadas no frontend.

Antes de usar Firestore com dados reais, valide as regras com o Firebase Emulator Suite e confirme que os caminhos e operações usados pela aplicação correspondem às regras. As regras não substituem validação no servidor para operações que precisem de autoridade ou integridade confiável.

## CI

O workflow em `.github/workflows/ci.yml` instala dependências a partir do lockfile e executa verificação de tipos, testes de regras e build em pushes e pull requests.

## Limitações conhecidas

- `src/App.tsx` ainda coordena uma quantidade grande de estado e comportamento; extrações incrementais para hooks/serviços testáveis são uma oportunidade de manutenção.
- O modo de persistência principal é por navegador e não oferece, por si só, salas multiplayer sincronizadas.
- A suíte de regras deve ser complementada com testes reais no emulador antes de tratar a configuração Firebase como pronta para produção.

## Licença

Consulte os cabeçalhos dos arquivos e confirme a licença do projeto antes de reutilizar ou distribuir o código. Ainda não há um arquivo `LICENSE` na raiz.
