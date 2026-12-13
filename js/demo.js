/**
 * Preview/test demo dataset — ONLY activated when URL contains ?demo=1.
 * Keeps real production app completely clean and strictly connected to private GitHub data.
 */

export function createDemoSnapshot() {
  const now = new Date();
  const iso = (minsAgo) => new Date(now.getTime() - minsAgo * 60000).toISOString();

  const categories = {
    version: 1,
    updatedAt: iso(1),
    categories: [
      {
        id: 'cat_demo_1',
        name: 'Gece teheccüdünde kalbe düşen sükût kırılması',
        status: 'active',
        likedCount: 3,
        unreadCount: 2,
        starredCount: 1,
        lastPreview: 'Karanlık kendi gölgesini unuttuğunda, kalpte sessiz bir kapı aralanır.',
        lastMessageAt: iso(3),
        createdAt: iso(2400),
        avatarHue: 152
      },
      {
        id: 'cat_demo_2',
        name: 'Söylenmemiş sözün boğazda taşlaşan ağırlığı',
        status: 'candidate',
        likedCount: 0,
        unreadCount: 2,
        starredCount: 0,
        lastPreview: 'Dilimden düşmeyen her cümle içimde ağır bir kış gibi birikti.',
        lastMessageAt: iso(12),
        createdAt: iso(12),
        avatarHue: 32
      },
      {
        id: 'cat_demo_3',
        name: 'İkindi gölgelerinin uzarken hatırlattığı fânilik',
        status: 'active',
        likedCount: 2,
        unreadCount: 0,
        starredCount: 1,
        lastPreview: 'Güneş eğildikçe insan kendi boyunun kısalığını fark eder.',
        lastMessageAt: iso(420),
        createdAt: iso(4800),
        avatarHue: 195
      }
    ]
  };

  const chats = {
    cat_demo_1: {
      id: 'cat_demo_1',
      name: 'Gece teheccüdünde kalbe düşen sükût kırılması',
      messages: [
        {
          id: 'nb_d1',
          text: 'Gece yarısı içime düşen o ince çatlak\nsözden önce sükûtu öğretti bana.',
          status: 'liked',
          starred: true,
          createdAt: iso(2400),
          reviewedAt: iso(2300),
          batchId: 'b1'
        },
        {
          id: 'nb_d2',
          text: 'Dua bazen kelimesiz kalmaktır\nçünkü dilin yetmediği yerde kalp kırılır.',
          status: 'liked',
          starred: false,
          createdAt: iso(1800),
          reviewedAt: iso(1700),
          batchId: 'b1'
        },
        {
          id: 'nb_d3',
          text: 'Uyuyan evlerin ortasında uyanık tek bir niyet\nbütün geceyi omuzlar.',
          status: 'liked',
          starred: false,
          createdAt: iso(900),
          reviewedAt: iso(850),
          batchId: 'b2'
        },
        {
          id: 'nb_d4',
          text: 'Sabaha yakın susuşlar\ngündüzün bütün gürültüsünden daha yüksek konuşur.',
          status: 'unread',
          starred: false,
          createdAt: iso(5),
          reviewedAt: null,
          batchId: 'b3'
        },
        {
          id: 'nb_d5',
          text: 'Karanlık kendi gölgesini unuttuğunda,\nkalpte sessiz bir kapı aralanır.',
          status: 'unread',
          starred: false,
          createdAt: iso(3),
          reviewedAt: null,
          batchId: 'b3'
        }
      ]
    },
    cat_demo_2: {
      id: 'cat_demo_2',
      name: 'Söylenmemiş sözün boğazda taşlaşan ağırlığı',
      messages: [
        {
          id: 'nb_d6',
          text: 'Susmak bazen sabır değil\niçeride yankılanan bir fırtınayı saklamaktır.',
          status: 'unread',
          starred: false,
          createdAt: iso(15),
          reviewedAt: null,
          batchId: 'b3'
        },
        {
          id: 'nb_d7',
          text: 'Dilimden düşmeyen her cümle\niçimde ağır bir kış gibi birikti.',
          status: 'unread',
          starred: false,
          createdAt: iso(12),
          reviewedAt: null,
          batchId: 'b3'
        }
      ]
    },
    cat_demo_3: {
      id: 'cat_demo_3',
      name: 'İkindi gölgelerinin uzarken hatırlattığı fânilik',
      messages: [
        {
          id: 'nb_d8',
          text: 'Güneş eğildikçe insan kendi boyunun kısalığını fark eder.',
          status: 'liked',
          starred: true,
          createdAt: iso(4800),
          reviewedAt: iso(4700),
          batchId: 'b0'
        },
        {
          id: 'nb_d9',
          text: 'Duvarlarda uzayan akşam izi\nkalıcı sandığımız ne varsa alıp götürür.',
          status: 'liked',
          starred: false,
          createdAt: iso(420),
          reviewedAt: iso(410),
          batchId: 'b2'
        }
      ]
    }
  };

  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const historyIndex = { months: [monthKey] };
  const historyMonths = {
    [monthKey]: {
      month: monthKey,
      items: [
        {
          id: 'nb_hist_1',
          text: 'Rüzgârın unuttuğu yaprak gibi savruldu vakit avucumdan.',
          originalCategoryId: 'cat_demo_old',
          originalCategoryName: 'Mevsim geçişlerinde hissedilen ince yabancılık',
          dismissedAt: iso(300),
          createdAt: iso(500),
          reason: 'passed'
        }
      ]
    }
  };

  const queue = {
    version: 1,
    defaultPrompt: 'Her biri yalnızca iki üç dizeden oluşan, kendi başına duran kısa ve sarsıcı şiirler yaz. Psikolojik çözümlemeler, felsefi açıklamalar veya süslü edebiyat cümleleri kurma; bunun yerine tek bir çarpıcı imgeyle insanın durumunu, dünyayla ya da birbiriyle olan gerilimini çıplak ve doğrudan söyle. Şiirsel olmayan sıradan veya sert kelimeleri bile gerektiğinde kullanmaktan çekinme; ama bunu yapay bir tuhaflık için değil, o anki hissi en keskin ve gizemli şekilde yakalamak için yap. Sözü uzatıp her şeyi açık etme; anlamın asıl ağırlığı söylenmeyen boşlukta kalsın.',
    defaultCount: 20,
    items: [
      {
        id: 'req_demo_1',
        seed: 'Ameller niyetlere göredir. Herkese niyet ettiği şey vardır.',
        count: 20,
        prompt: 'Her biri yalnızca iki üç dizeden oluşan, kendi başına duran kısa ve sarsıcı şiirler yaz. Psikolojik çözümlemeler, felsefi açıklamalar veya süslü edebiyat cümleleri kurma; bunun yerine tek bir çarpıcı imgeyle insanın durumunu, dünyayla ya da birbiriyle olan gerilimini çıplak ve doğrudan söyle. Şiirsel olmayan sıradan veya sert kelimeleri bile gerektiğinde kullanmaktan çekinme; ama bunu yapay bir tuhaflık için değil, o anki hissi en keskin ve gizemli şekilde yakalamak için yap. Sözü uzatıp her şeyi açık etme; anlamın asıl ağırlığı söylenmeyen boşlukta kalsın.',
        status: 'pending',
        createdAt: iso(45),
        processedAt: null,
        generatedCount: null
      },
      {
        id: 'req_demo_0',
        seed: 'Sabır, musibetin ilk anında gösterilendir.',
        count: 20,
        prompt: 'Her biri yalnızca iki üç dizeden oluşan, kendi başına duran kısa ve sarsıcı şiirler yaz. Psikolojik çözümlemeler, felsefi açıklamalar veya süslü edebiyat cümleleri kurma; bunun yerine tek bir çarpıcı imgeyle insanın durumunu, dünyayla ya da birbiriyle olan gerilimini çıplak ve doğrudan söyle. Şiirsel olmayan sıradan veya sert kelimeleri bile gerektiğinde kullanmaktan çekinme; ama bunu yapay bir tuhaflık için değil, o anki hissi en keskin ve gizemli şekilde yakalamak için yap. Sözü uzatıp her şeyi açık etme; anlamın asıl ağırlığı söylenmeyen boşlukta kalsın.',
        status: 'done',
        createdAt: iso(1440),
        processedAt: iso(1380),
        generatedCount: 20
      }
    ]
  };

  const inputsIndex = { months: [monthKey] };
  const inputsMonths = {
    [monthKey]: {
      month: monthKey,
      items: [
        {
          id: 'inp_demo_1',
          batchId: 'b3',
          title: 'Riyâzü’s-Sâlihîn · Gece İbadeti ve Sükût',
          seed:
            'Ebû Hüreyre (r.a.) rivayet ediyor: Resûlullah (s.a.v.) şöyle buyurdu:\n\n“Rabbimiz her gecenin son üçte biri kaldığında dünya semasına rahmetiyle tecelli eder ve şöyle buyurur: Bana dua eden yok mu, duasını kabul edeyim! Benden isteyen yok mu, ona vereyim! Benden bağışlanma dileyen yok mu, onu bağışlayayım!”\n\nGecenin sessizliği insanın kendi içindeki gürültüyü susturduğu andır; dilin yorulduğu yerde kalbin ince kırılışı başlar.',
          generatedCount: 20,
          categories: [
            { id: 'cat_demo_1', name: 'Gece teheccüdünde kalbe düşen sükût kırılması' },
            { id: 'cat_demo_2', name: 'Söylenmemiş sözün boğazda taşlaşan ağırlığı' }
          ],
          sourceKind: 'source',
          createdAt: iso(15)
        },
        {
          id: 'inp_demo_2',
          batchId: 'b2',
          title: 'İkindi Vakti ve Fânilik Üzerine',
          seed:
            '“Dünyada bir garip yahut bir yolcu gibi ol.” (Buhârî, Rikâk 3)\n\nİbn Ömer (r.a.) derdi ki: “Akşama ulaştığında sabahı bekleme, sabaha ulaştığında da akşamı bekleme. Sağlıklı iken hastalığın için, hayatta iken de ölümün için hazırlık yap.”',
          generatedCount: 20,
          categories: [
            { id: 'cat_demo_3', name: 'İkindi gölgelerinin uzarken hatırlattığı fânilik' }
          ],
          sourceKind: 'direct',
          createdAt: iso(430)
        }
      ]
    }
  };

  return { categories, chats, historyIndex, historyMonths, inputsIndex, inputsMonths, queue };
}
