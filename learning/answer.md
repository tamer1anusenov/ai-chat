### 1. Какие есть стратегии обработки missing values и когда какую выбрать?
стратегия зависит от модели и каким образом vslues is missing is there закономерность MCAR, MAR, MNAR. для линейных моделей можно юзать медианой наполнить данные я для бустинга можно оставить нан валью, я для более сложных можно применить MICE где мы изучаем заканомерности и ссответвенно можем даже юзать модели для запонение данных kNN.


### 2. Чем плохо простое заполнение средним/медианой в проде?
проде плохо mean and median cause it may be results in the bias, или же перекоса в одну сторону я бы в проде юзал сложные модели для этого и обезятелен флаг ismissing.


### 3. Что такое MNAR (missing not at random) и почему это важно для feature engineering?
Mnar is missing not at random - мы тереям данные по отпрелененному закону и это может говорить о том что у нас данные leakeage. 


### 4. One-hot vs label encoding vs target/mean encoding — плюсы, минусы, когда что использовать?\
one hot - лучше для линейных моделей плюсы: бинарный, понятный и интерпретируемый, нет таргет ликейдж минусы: если у нас 100 уникальных значениии то фич тоже будет 100 что приводит к оверфиттингу и памяти много нужно будет
label encoding - best fits when we have ordinally когда у них есть собссеттных порядок плюсы: хорошо подходит с деревьями 

target mean encoding - from a lot of features it can give you the one. it is usefull high cardinality tasks. disandvanatge is: target leakeage if we dont calcuate it properly, for train need to calculate it out of fold, aprt from the test, for the test use mapping from the train.


### 5. Что такое target leakage при target encoding и как его избежать?

